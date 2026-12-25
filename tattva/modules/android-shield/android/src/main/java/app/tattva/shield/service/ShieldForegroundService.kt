package app.tattva.shield.service

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import app.tattva.shield.config.ShieldConfigStore

/**
 * OEM survival (PDR 7.2): keeps the `:shield` process in the foreground state while
 * blocking is on, so aggressive battery managers are less likely to kill the
 * accessibility service.
 *
 * Declared `foregroundServiceType="specialUse"` with a
 * `PROPERTY_SPECIAL_USE_FGS_SUBTYPE` property in the manifest. It is never
 * `shortService` or `dataSync`: those are time-limited, and `dataSync` may not be
 * started from `BOOT_COMPLETED` on Android 15+.
 *
 * It does no work of its own and opens no network connection.
 */
class ShieldForegroundService : Service() {
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    // startForegroundService() obliges us to call startForeground() promptly, even if we stop right after.
    try {
      val notification = ShieldNotifications.foreground(this)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        startForeground(ShieldNotifications.ID_FOREGROUND, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      } else {
        startForeground(ShieldNotifications.ID_FOREGROUND, notification)
      }
    } catch (_: RuntimeException) {
      // ForegroundServiceStartNotAllowedException and friends: run without the foreground state.
      stopSelf()
      return START_NOT_STICKY
    }

    val rules = ShieldConfigStore(this).read().rules
    val wanted = rules.blockingEnabled && rules.disclosureAccepted && ShieldServiceState.isToggledOnInSettings(this)
    if (!wanted) {
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
      return START_NOT_STICKY
    }
    return START_STICKY
  }

  override fun onBind(intent: Intent?): IBinder? = null

  companion object {
    /** Starts or stops the service. Safe to call repeatedly and from any process of the app. */
    fun sync(context: Context, shouldRun: Boolean) {
      val intent = Intent(context, ShieldForegroundService::class.java)
      try {
        if (shouldRun) context.startForegroundService(intent) else context.stopService(intent)
      } catch (_: RuntimeException) {
        // Background start refused (IllegalStateException / ForegroundServiceStartNotAllowedException).
        // The accessibility service keeps working; only the extra foreground priority is missing.
      }
    }
  }
}
