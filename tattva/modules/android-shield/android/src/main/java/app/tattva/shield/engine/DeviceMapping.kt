package app.tattva.shield.engine

/** Maps Android values onto the cross-platform `DeviceCapabilitySnapshot` vocabulary. */
object DeviceMapping {
  // android.os.PowerManager.THERMAL_STATUS_* values, restated so this file stays free of android imports.
  const val THERMAL_STATUS_NONE = 0
  const val THERMAL_STATUS_LIGHT = 1
  const val THERMAL_STATUS_MODERATE = 2
  const val THERMAL_STATUS_SEVERE = 3
  const val THERMAL_STATUS_CRITICAL = 4
  const val THERMAL_STATUS_EMERGENCY = 5
  const val THERMAL_STATUS_SHUTDOWN = 6

  /** `ThermalState` in DeviceTierResolver.ts: "nominal" | "fair" | "serious" | "critical". */
  fun thermalState(powerManagerThermalStatus: Int): String = when (powerManagerThermalStatus) {
    THERMAL_STATUS_NONE -> "nominal"
    THERMAL_STATUS_LIGHT, THERMAL_STATUS_MODERATE -> "fair"
    THERMAL_STATUS_SEVERE -> "serious"
    THERMAL_STATUS_CRITICAL, THERMAL_STATUS_EMERGENCY, THERMAL_STATUS_SHUTDOWN -> "critical"
    else -> if (powerManagerThermalStatus < THERMAL_STATUS_NONE) "nominal" else "critical"
  }

  /** Highest refresh rate among the display's supported modes, rounded, never below 60. */
  fun maxRefreshRateHz(supportedRefreshRates: List<Float>, currentRefreshRate: Float): Int {
    val best = (supportedRefreshRates + currentRefreshRate).filter { it.isFinite() && it > 0f }.maxOrNull() ?: 60f
    return Math.round(best).coerceAtLeast(60)
  }
}
