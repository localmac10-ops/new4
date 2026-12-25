package app.tattva.shield.service

import android.accessibilityservice.AccessibilityServiceInfo
import android.content.ComponentName
import android.content.Context
import android.provider.Settings
import android.view.accessibility.AccessibilityManager

internal object ShieldServiceState {
  fun component(context: Context): ComponentName = ComponentName(context, TattvaAccessibilityService::class.java)

  /**
   * True when our service is in `AccessibilityManager.getEnabledAccessibilityServiceList`.
   * This is the definition of `authorization == "approved"` and of the heartbeat check.
   */
  fun isServiceEnabled(context: Context): Boolean {
    val manager = context.getSystemService(AccessibilityManager::class.java) ?: return false
    val me = component(context)
    return manager.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK).any { info ->
      val service = info.resolveInfo?.serviceInfo
      service != null && service.packageName == me.packageName && service.name == me.className
    }
  }

  /**
   * True when the user's toggle in Settings is still on, even if the system has not
   * (re)bound the service. Used by `repair()` to tell "turned off" from "killed".
   */
  fun isToggledOnInSettings(context: Context): Boolean {
    val raw = try {
      Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
    } catch (_: RuntimeException) {
      null
    } ?: return false
    val me = component(context)
    return raw.split(':').any { ComponentName.unflattenFromString(it) == me }
  }
}
