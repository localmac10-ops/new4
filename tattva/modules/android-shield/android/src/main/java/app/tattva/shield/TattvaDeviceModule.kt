package app.tattva.shield

import android.app.ActivityManager
import android.content.Context
import android.hardware.display.DisplayManager
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.view.Display
import app.tattva.shield.engine.DeviceMapping
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * JS name `TattvaDevice`. One cheap read of hardware and accessibility state for
 * `DeviceTierResolver` (PDR 5.1). Returns `DeviceCapabilitySnapshot`.
 */
class TattvaDeviceModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TattvaDevice")

    AsyncFunction("getCapabilitySnapshot") {
      snapshot(context)
    }
  }

  private fun snapshot(context: Context): Map<String, Any?> {
    val activityManager = context.getSystemService(ActivityManager::class.java)
    val powerManager = context.getSystemService(PowerManager::class.java)

    val mediaPerformanceClass =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) Build.VERSION.MEDIA_PERFORMANCE_CLASS else 0

    val display: Display? = context.getSystemService(DisplayManager::class.java)?.getDisplay(Display.DEFAULT_DISPLAY)
    val maxRefreshRate = DeviceMapping.maxRefreshRateHz(
      supportedRefreshRates = display?.supportedModes?.map { it.refreshRate } ?: emptyList(),
      currentRefreshRate = display?.refreshRate ?: 60f,
    )

    val animatorScale = try {
      Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
    } catch (_: RuntimeException) {
      1f
    }

    return mapOf(
      "platform" to "android",
      "isLowRamDevice" to (activityManager?.isLowRamDevice ?: false),
      "androidMediaPerformanceClass" to mediaPerformanceClass,
      "maxRefreshRateHz" to maxRefreshRate,
      "thermalState" to DeviceMapping.thermalState(powerManager?.currentThermalStatus ?: 0),
      "lowPowerModeEnabled" to (powerManager?.isPowerSaveMode ?: false),
      "prefersReducedResourceUsage" to false,
      "reduceMotionEnabled" to (animatorScale == 0f),
      "reduceTransparencyEnabled" to false,
    )
  }
}
