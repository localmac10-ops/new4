package app.tattva.shield.service

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import app.tattva.shield.engine.OemSettingsCatalog
import app.tattva.shield.engine.OemVendor
import app.tattva.shield.engine.SettingsTarget

/** Opens the settings screen for one OEM Fix Wizard step. The catalog itself is pure data in the engine package. */
internal object OemSettingsLauncher {
  fun vendor(): OemVendor = OemSettingsCatalog.vendorFor(Build.MANUFACTURER, Build.BRAND)

  /**
   * Tries each target of the step in order.
   * @return false when the step has no deep link or nothing could be opened.
   */
  fun open(context: Context, vendor: OemVendor, stepIndex: Int): Boolean {
    val step = OemSettingsCatalog.step(vendor, stepIndex) ?: return false
    for (target in step.targets) {
      val intent = intentFor(context, target).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        // No resolveActivity() pre-check on purpose: these vendor packages are not in our
        // <queries>, so they are invisible to PackageManager, yet an explicit start still works.
        context.startActivity(intent)
        return true
      } catch (_: RuntimeException) {
        // ActivityNotFoundException (not this OS version) or SecurityException (not exported): try the next one.
      }
    }
    return false
  }

  private fun intentFor(context: Context, target: SettingsTarget): Intent = when (target) {
    is SettingsTarget.Component -> Intent().apply {
      component = ComponentName(target.packageName, target.className)
      for (key in target.packageExtraKeys) putExtra(key, context.packageName)
    }
    SettingsTarget.AppDetails ->
      Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
    SettingsTarget.BatteryOptimizationList -> Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
  }

  /**
   * Accessibility settings. The two `:settings:` extras are an undocumented AOSP
   * convention that scrolls to and highlights our service; Settings apps that do not
   * know them ignore them.
   */
  fun openAccessibilitySettings(context: Context): Boolean {
    val component = ShieldServiceState.component(context).flattenToString()
    val args = android.os.Bundle().apply { putString(":settings:fragment_args_key", component) }
    val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      .putExtra(":settings:fragment_args_key", component)
      .putExtra(":settings:show_fragment_args", args)
    return try {
      context.startActivity(intent)
      true
    } catch (_: RuntimeException) {
      false
    }
  }
}
