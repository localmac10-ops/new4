package app.tattva.shield

import android.content.Context
import android.content.Intent
import app.tattva.shield.config.HeartbeatStore
import app.tattva.shield.config.OverlayContext
import app.tattva.shield.config.ShieldConfigStore
import app.tattva.shield.service.OemSettingsLauncher
import app.tattva.shield.service.ShieldForegroundService
import app.tattva.shield.service.ShieldHeartbeat
import app.tattva.shield.service.ShieldNotifications
import app.tattva.shield.service.ShieldServiceState
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/** `AndroidFeedRules` in ShieldBridge.ts. */
class AndroidFeedRulesRecord : Record {
  @Field var instagramReels: Boolean = true
  @Field var youtubeShorts: Boolean = true
  @Field var tiktok: Boolean = true
  @Field var friendSentReelGrace: Boolean = true
}

/** `ShieldOverlayContext` in ShieldBridge.ts. */
class ShieldOverlayContextRecord : Record {
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var primaryButton: String = ""
}

internal class UnsupportedOnAndroidException(function: String) :
  CodedException("E_UNSUPPORTED", "TattvaShield.$function is not available on Android.", null)

internal class DisclosureRequiredException :
  CodedException(
    "E_DISCLOSURE_REQUIRED",
    "The Prominent Disclosure must be accepted before Accessibility settings are opened.",
    null,
  )

/**
 * JS name `TattvaShield`. Implements `ShieldNativeModule` (src/services/native-bridge/ShieldBridge.ts).
 *
 * Runs in the main process. It only writes configuration and reads status; the
 * blocker itself lives in the `:shield` process and is reached through
 * [ShieldConfigStore] (atomic file + package-scoped broadcast).
 */
class TattvaShieldModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TattvaShield")

    AsyncFunction("getStatus") {
      val context = context
      refreshHeartbeat(context)
      status(context)
    }

    AsyncFunction("requestAuthorization") {
      val context = context
      if (!ShieldConfigStore(context).read().rules.disclosureAccepted) throw DisclosureRequiredException()
      val launcher = appContext.currentActivity ?: context
      if (!OemSettingsLauncher.openAccessibilitySettings(launcher)) {
        throw CodedException("E_SETTINGS_UNAVAILABLE", "Accessibility settings could not be opened.", null)
      }
      // The user has not toggled anything yet: this is the status right now. Call getStatus() on resume.
      authorization(context)
    }

    AsyncFunction("setProminentDisclosureAccepted") { accepted: Boolean ->
      ShieldConfigStore(context).update { it.copy(rules = it.rules.copy(disclosureAccepted = accepted)) }
      Unit
    }

    AsyncFunction("presentActivityPicker") {
      // iOS only (FamilyActivityPicker).
      unsupported("presentActivityPicker")
    }

    AsyncFunction("setAndroidFeedRules") { rules: AndroidFeedRulesRecord ->
      ShieldConfigStore(context).update {
        it.copy(
          rules = it.rules.copy(
            instagramReels = rules.instagramReels,
            youtubeShorts = rules.youtubeShorts,
            tiktok = rules.tiktok,
            friendSentReelGrace = rules.friendSentReelGrace,
          ),
        )
      }
      Unit
    }

    AsyncFunction("setBlockingEnabled") { enabled: Boolean ->
      val context = context
      ShieldConfigStore(context).update { it.copy(rules = it.rules.copy(blockingEnabled = enabled)) }
      if (enabled) {
        ShieldHeartbeat.schedule(context)
      } else {
        ShieldHeartbeat.cancel(context)
        ShieldNotifications.cancelRepair(context)
      }
      Unit
    }

    AsyncFunction("setOverlayContext") { overlay: ShieldOverlayContextRecord ->
      ShieldConfigStore(context).update {
        it.copy(overlay = OverlayContext(overlay.title, overlay.body, overlay.primaryButton))
      }
      Unit
    }

    AsyncFunction("getOemVendor") {
      OemSettingsLauncher.vendor().jsValue
    }

    AsyncFunction("openOemSettings") { stepIndex: Int ->
      val launcher = appContext.currentActivity ?: context
      OemSettingsLauncher.open(launcher, OemSettingsLauncher.vendor(), stepIndex)
    }

    AsyncFunction("repair") {
      repair(context)
      status(context)
    }
  }

  /**
   * Re-applies blocking after the OS or OEM disabled it: restarts what an app is allowed
   * to restart, and sends the user to Accessibility settings for the one thing only they can do.
   */
  private fun repair(context: Context) {
    val rules = ShieldConfigStore(context).read().rules
    if (!rules.blockingEnabled || !rules.disclosureAccepted) return
    ShieldHeartbeat.schedule(context)

    // Async functions run on the modules queue, not the main thread, so the blocking ping is fine here.
    val alive = ShieldServiceState.isServiceEnabled(context) && ShieldHeartbeat.ping(context)
    if (alive) {
      // Make the service re-read its config and re-assert its foreground service.
      context.sendBroadcast(Intent(ShieldConfigStore.ACTION_CONFIG_CHANGED).setPackage(context.packageName))
      ShieldForegroundService.sync(context, shouldRun = true)
      ShieldNotifications.cancelRepair(context)
    } else {
      // Turned off, or still toggled on but killed: either way only the user can re-bind it.
      OemSettingsLauncher.openAccessibilitySettings(appContext.currentActivity ?: context)
    }
  }

  /** Typed as the iOS result so the function keeps a concrete return type; it always throws. */
  private fun unsupported(function: String): Map<String, Any?> = throw UnsupportedOnAndroidException(function)

  /**
   * Asks the live service to rewrite its heartbeat before the status is read.
   *
   * The service's own 5-minute tick runs on `Handler.postDelayed` (uptime clock), which
   * stands still in deep sleep, and WorkManager is deferred in Doze. After a night on the
   * nightstand the stored heartbeat can be hours old on a perfectly healthy service, and
   * JS would show a false "Shield stopped" banner. A dead service does not answer, so
   * its heartbeat stays stale after the ping times out (2 s).
   *
   * Must not run on the main thread: [ShieldHeartbeat.ping] waits for a result that is
   * delivered on the main looper. Expo runs `AsyncFunction` bodies on its own
   * `expo.modules.AsyncFunctionQueue` HandlerThread, and `ping` returns false at once if
   * it ever finds itself on the main looper.
   */
  private fun refreshHeartbeat(context: Context) {
    val rules = ShieldConfigStore(context).read().rules
    if (!rules.blockingEnabled || !rules.disclosureAccepted) return
    if (!ShieldServiceState.isServiceEnabled(context)) return
    val last = HeartbeatStore(context).read()
    val ageMs = if (last == null) Long.MAX_VALUE else System.currentTimeMillis() - last
    // Already fresh (the service throttles its own writes to one a minute): nothing to gain.
    if (ageMs in 0L until HEARTBEAT_FRESH_MS) return
    ShieldHeartbeat.ping(context)
  }

  private fun authorization(context: Context): String =
    if (ShieldServiceState.isServiceEnabled(context)) "approved" else "not_determined"

  /** `ShieldStatus` in ShieldBridge.ts. */
  private fun status(context: Context): Map<String, Any?> {
    val rules = ShieldConfigStore(context).read().rules
    val approved = ShieldServiceState.isServiceEnabled(context)
    return mapOf(
      "authorization" to if (approved) "approved" else "not_determined",
      "blockingActive" to (approved && rules.anyAppEnabled),
      "lastHeartbeatMs" to HeartbeatStore(context).read()?.toDouble(),
      "prominentDisclosureAccepted" to rules.disclosureAccepted,
    )
  }

  private companion object {
    const val HEARTBEAT_FRESH_MS = 60_000L
  }
}
