package app.tattva.shield.service

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequest
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import app.tattva.shield.config.HeartbeatStore
import app.tattva.shield.config.ShieldConfigStore
import app.tattva.shield.engine.ShieldHealth
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/**
 * Shield Health Heartbeat (PDR 7.2). Every 30 minutes, in the main process:
 *  1. is our service still in `AccessibilityManager.getEnabledAccessibilityServiceList()`?
 *  2. ping the `:shield` process, which refreshes `lastHeartbeatTs` if it is alive;
 *  3. judge the heartbeat age.
 * If the user wants blocking but the OS/OEM switched it off, post "Repair Shield".
 */
class ShieldHeartbeatWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
  override fun doWork(): Result {
    ShieldHeartbeat.check(applicationContext)
    return Result.success()
  }
}

object ShieldHeartbeat {
  private const val UNIQUE_WORK = "tattva_shield_heartbeat"
  private const val INTERVAL_MINUTES = 30L
  private const val PING_TIMEOUT_MS = 2_000L

  /** Idempotent. Keeps an already scheduled chain so its 30-minute phase is not reset. */
  fun schedule(context: Context) {
    val request = PeriodicWorkRequest.Builder(ShieldHeartbeatWorker::class.java, INTERVAL_MINUTES, TimeUnit.MINUTES).build()
    WorkManager.getInstance(context.applicationContext)
      .enqueueUniquePeriodicWork(UNIQUE_WORK, ExistingPeriodicWorkPolicy.KEEP, request)
  }

  fun cancel(context: Context) {
    WorkManager.getInstance(context.applicationContext).cancelUniqueWork(UNIQUE_WORK)
  }

  /**
   * Runs the health check once and posts or clears the repair notification.
   * Blocks for up to [PING_TIMEOUT_MS]; call it from a background thread.
   */
  fun check(context: Context): ShieldHealth {
    val appContext = context.applicationContext
    val rules = ShieldConfigStore(appContext).read().rules
    val enabled = ShieldServiceState.isServiceEnabled(appContext)
    if (enabled && rules.blockingEnabled && rules.disclosureAccepted) ping(appContext)
    val health = ShieldHealth.evaluate(
      rules = rules,
      serviceEnabled = enabled,
      lastHeartbeatMs = HeartbeatStore(appContext).read(),
      nowMs = System.currentTimeMillis(),
    )
    if (health.needsRepair) ShieldNotifications.postRepair(appContext) else ShieldNotifications.cancelRepair(appContext)
    return health
  }

  /**
   * Ordered, package-scoped broadcast to the receiver the accessibility service registers
   * at runtime. A live service answers within milliseconds and rewrites the heartbeat
   * file before answering; a dead process never answers.
   */
  fun ping(context: Context): Boolean {
    if (Looper.myLooper() == Looper.getMainLooper()) return false
    val latch = CountDownLatch(1)
    var alive = false
    val resultReceiver = object : BroadcastReceiver() {
      override fun onReceive(receiverContext: Context, intent: Intent) {
        alive = resultCode == TattvaAccessibilityService.PING_RESULT_ALIVE
        latch.countDown()
      }
    }
    val intent = Intent(TattvaAccessibilityService.ACTION_PING).setPackage(context.packageName)
    context.sendOrderedBroadcast(
      intent,
      null,
      resultReceiver,
      Handler(Looper.getMainLooper()),
      Activity.RESULT_CANCELED,
      null,
      null,
    )
    return try {
      latch.await(PING_TIMEOUT_MS, TimeUnit.MILLISECONDS) && alive
    } catch (_: InterruptedException) {
      Thread.currentThread().interrupt()
      false
    }
  }
}
