package app.tattva.shield.service

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import app.tattva.shield.config.ShieldConfigStore

/**
 * After a reboot or an app update: re-arm the 30-minute heartbeat and bring the
 * specialUse foreground service back. The system re-binds an enabled
 * accessibility service by itself; if an OEM prevents that, the next heartbeat
 * check posts "Repair Shield".
 */
class ShieldBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> Unit
      else -> return
    }
    val rules = ShieldConfigStore(context).read().rules
    if (!rules.blockingEnabled || !rules.disclosureAccepted) return
    try {
      ShieldHeartbeat.schedule(context)
    } catch (_: RuntimeException) {
      // WorkManager not initialised in this process: the app re-schedules on next launch.
    }
    if (ShieldServiceState.isToggledOnInSettings(context)) {
      ShieldForegroundService.sync(context, shouldRun = true)
    }
  }
}
