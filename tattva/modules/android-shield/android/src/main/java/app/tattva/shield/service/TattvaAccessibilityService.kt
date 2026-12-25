package app.tattva.shield.service

import android.accessibilityservice.AccessibilityService
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.accessibility.AccessibilityEvent
import app.tattva.shield.config.HeartbeatStore
import app.tattva.shield.config.ShieldConfig
import app.tattva.shield.config.ShieldConfigStore
import app.tattva.shield.engine.BlockAction
import app.tattva.shield.engine.BlockDecisionEngine
import app.tattva.shield.engine.Decision
import app.tattva.shield.engine.EventKind
import app.tattva.shield.engine.FeedDetector
import app.tattva.shield.engine.RetryPolicy
import app.tattva.shield.engine.ScreenSnapshot

/**
 * Reels/Shorts-only blocker (PDR 7.2).
 *
 * Runs in the `:shield` process and never touches React Native. Every decision
 * is made by the pure engine in `app.tattva.shield.engine`; this class only
 * wires Android events to it.
 *
 * What it reads: the layout structure (bounds, class names, resource IDs) of
 * windows of the three packages in `packageNames`, and only while the user has
 * blocking switched on for that app. What it never does: read node text, log
 * anything about a screen, keep a screen in memory after the decision, write
 * screen data to disk, or open a network connection.
 */
class TattvaAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val retryToken = Any()
  private val blockScreenToken = Any()
  private val detector = FeedDetector()
  private val engine = BlockDecisionEngine()
  private val retryPolicy = RetryPolicy()
  private val versionCodes = HashMap<String, CachedVersion>()

  private lateinit var configStore: ShieldConfigStore
  private lateinit var heartbeatStore: HeartbeatStore
  private var config = ShieldConfig()
  private var configStamp = 0L
  private var connected = false
  private var receiverRegistered = false
  private var lastHeartbeatWriteAt = Long.MIN_VALUE
  private var windowOriginX = 0
  private var windowOriginY = 0

  private class CachedVersion(val versionCode: Long, val readAtMs: Long)

  private val controlReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      when (intent.action) {
        ShieldConfigStore.ACTION_CONFIG_CHANGED -> reloadConfig()
        ACTION_PING -> {
          // The 30-minute health check asks "are you alive?". Answering refreshes the heartbeat.
          reloadConfig()
          writeHeartbeat(force = true)
          if (isOrderedBroadcast) resultCode = PING_RESULT_ALIVE
        }
      }
    }
  }

  private val heartbeatTick = object : Runnable {
    override fun run() {
      if (!connected) return
      writeHeartbeat(force = true)
      handler.postDelayed(this, HEARTBEAT_TICK_MS)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    configStore = ShieldConfigStore(this)
    heartbeatStore = HeartbeatStore(this)
    connected = true
    registerControlReceiver()
    reloadConfig()
    writeHeartbeat(force = true)
    handler.removeCallbacks(heartbeatTick)
    handler.postDelayed(heartbeatTick, HEARTBEAT_TICK_MS)
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null || !connected) return
    val kind = when (event.eventType) {
      AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED -> EventKind.WINDOW_STATE_CHANGED
      AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED -> EventKind.WINDOW_CONTENT_CHANGED
      AccessibilityEvent.TYPE_VIEW_SCROLLED -> EventKind.VIEW_SCROLLED
      else -> return
    }
    val packageName = event.packageName?.toString() ?: return
    try {
      // Safety net for a missed config broadcast: one `stat` call per window change.
      if (kind == EventKind.WINDOW_STATE_CHANGED) reloadConfigIfFileChanged()
      // Cheapest possible exit: blocking off, no consent, app not selected, or not one of the three packages.
      if (!engine.isWatching(packageName)) return
      val now = SystemClock.elapsedRealtime()
      val swipeCompleted = kind == EventKind.VIEW_SCROLLED &&
        engine.onScroll(packageName, now, AccessibilityNodeAdapter.scrollInfo(event, windowOriginX, windowOriginY))
      val plan = retryPolicy.onEvent(kind, now, force = swipeCompleted)
      if (plan.evaluateNow && evaluate(packageName, now)) return
      if (plan.scheduleOffsetsMs.isNotEmpty()) scheduleRetryChecks(packageName, plan.scheduleOffsetsMs)
      writeHeartbeat(force = false)
    } catch (_: RuntimeException) {
      // A stale node or a dying window must never take the service down. Nothing is logged on purpose.
    }
  }

  /**
   * Reads the active window once and asks the engine what to do.
   * @return true when a block was issued.
   */
  private fun evaluate(packageName: String, nowMs: Long): Boolean {
    val root = rootInActiveWindow ?: return false
    try {
      // The active window can already belong to someone else (our own block screen, the launcher).
      if (root.packageName?.toString() != packageName) return false
      val tree = AccessibilityNodeAdapter.snapshot(root) ?: return false
      windowOriginX = tree.originX
      windowOriginY = tree.originY
      val screen = ScreenSnapshot(packageName, versionCodeOf(packageName, nowMs), tree.width, tree.height, tree.root)
      val decision = engine.onDetection(packageName, nowMs, detector.detect(screen))
      if (decision is Decision.Block) {
        block(decision.action)
        return true
      }
      return false
    } finally {
      AccessibilityNodeAdapter.recycle(root)
    }
  }

  /** Bounded incremental retry checks: at most one burst (+100/+250/+500 ms) is ever pending. */
  private fun scheduleRetryChecks(packageName: String, offsetsMs: List<Long>) {
    handler.removeCallbacksAndMessages(retryToken)
    val base = SystemClock.uptimeMillis()
    for (offset in offsetsMs) {
      handler.postAtTime({ runRetryCheck(packageName) }, retryToken, base + offset)
    }
  }

  private fun runRetryCheck(packageName: String) {
    if (!connected || !engine.isWatching(packageName)) return
    try {
      val now = SystemClock.elapsedRealtime()
      retryPolicy.onEvent(EventKind.RETRY_CHECK, now)
      evaluate(packageName, now)
    } catch (_: RuntimeException) {
      // Same reasoning as in onAccessibilityEvent.
    }
  }

  private fun block(action: BlockAction) {
    handler.removeCallbacksAndMessages(retryToken)
    retryPolicy.reset()
    performGlobalAction(if (action == BlockAction.HOME) GLOBAL_ACTION_HOME else GLOBAL_ACTION_BACK)
    // Give the BACK/HOME key time to reach the feed before our own screen takes focus;
    // otherwise the key could land on the block screen instead.
    handler.postAtTime(
      {
        try {
          startActivity(ShieldBlockActivity.launchIntent(this))
        } catch (_: RuntimeException) {
          // Background-activity launch refused by the OS/OEM: the feed was still left via BACK/HOME.
        }
      },
      blockScreenToken,
      SystemClock.uptimeMillis() + BLOCK_SCREEN_DELAY_MS,
    )
  }

  private fun versionCodeOf(packageName: String, nowMs: Long): Long {
    val cached = versionCodes[packageName]
    if (cached != null && nowMs - cached.readAtMs < VERSION_CACHE_MS) return cached.versionCode
    val versionCode = try {
      packageManager.getPackageInfo(packageName, 0).longVersionCode
    } catch (_: Exception) {
      // Unknown version: assume the newest build, i.e. the open-ended top range of the selector table.
      Long.MAX_VALUE
    }
    versionCodes[packageName] = CachedVersion(versionCode, nowMs)
    return versionCode
  }

  private fun reloadConfig() {
    if (!connected) return
    configStamp = configStore.lastModified()
    config = configStore.read()
    engine.updateRules(config.rules)
    if (!config.rules.anyAppEnabled) {
      handler.removeCallbacksAndMessages(retryToken)
      retryPolicy.reset()
    }
    ShieldForegroundService.sync(this, shouldRun = config.rules.blockingEnabled && config.rules.disclosureAccepted)
  }

  private fun reloadConfigIfFileChanged() {
    if (configStore.lastModified() != configStamp) reloadConfig()
  }

  private fun writeHeartbeat(force: Boolean) {
    val now = SystemClock.elapsedRealtime()
    if (!force && lastHeartbeatWriteAt != Long.MIN_VALUE && now - lastHeartbeatWriteAt < HEARTBEAT_MIN_INTERVAL_MS) return
    lastHeartbeatWriteAt = now
    heartbeatStore.write(System.currentTimeMillis())
  }

  @SuppressLint("UnspecifiedRegisterReceiverFlag")
  private fun registerControlReceiver() {
    if (receiverRegistered) return
    val filter = IntentFilter().apply {
      addAction(ShieldConfigStore.ACTION_CONFIG_CHANGED)
      addAction(ACTION_PING)
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      registerReceiver(controlReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      // Before API 33 a runtime receiver cannot be marked not-exported. Both actions are
      // harmless if another app sends them: one re-reads our own file, one refreshes the heartbeat.
      registerReceiver(controlReceiver, filter)
    }
    receiverRegistered = true
  }

  private fun shutDown() {
    connected = false
    handler.removeCallbacksAndMessages(null)
    if (receiverRegistered) {
      try {
        unregisterReceiver(controlReceiver)
      } catch (_: IllegalArgumentException) {
        // Already unregistered.
      }
      receiverRegistered = false
    }
    ShieldForegroundService.sync(this, shouldRun = false)
  }

  override fun onInterrupt() {
    // Nothing to interrupt: the service gives no spoken or haptic feedback.
  }

  override fun onUnbind(intent: Intent?): Boolean {
    shutDown()
    return super.onUnbind(intent)
  }

  override fun onDestroy() {
    shutDown()
    super.onDestroy()
  }

  companion object {
    /** Ordered, package-scoped broadcast from the heartbeat worker. */
    const val ACTION_PING = "app.tattva.shield.action.PING"
    const val PING_RESULT_ALIVE = 1

    private const val HEARTBEAT_TICK_MS = 5 * 60 * 1000L
    private const val HEARTBEAT_MIN_INTERVAL_MS = 60 * 1000L
    private const val VERSION_CACHE_MS = 10 * 60 * 1000L
    private const val BLOCK_SCREEN_DELAY_MS = 300L
  }
}
