package app.tattva.shield.engine

/**
 * OEM Fix Wizard data: which vendor a device is, and which settings screen to try for
 * each wizard step. Step order per vendor matches `ShieldCopy.oemFixInstructions` in
 * `src/core/copy/ShieldCopy.ts`; change both together.
 *
 * The vendor component names below are undocumented, differ between OS versions and
 * regions, and are often not exported. The launcher tries them in order and falls
 * back to a stock Android screen. All of them are RECALLED, UNVERIFIED.
 */
enum class OemVendor(val jsValue: String) {
  XIAOMI("xiaomi"),
  SAMSUNG("samsung"),
  OPPO("oppo"),
  VIVO("vivo"),
  ONEPLUS("oneplus"),
  GENERIC("generic"),
}

/** One thing the launcher can try to open. */
sealed class SettingsTarget {
  /** An explicit vendor activity. [packageExtraKeys] receive our package name as string extras. */
  data class Component(
    val packageName: String,
    val className: String,
    val packageExtraKeys: List<String> = emptyList(),
  ) : SettingsTarget()

  /** `Settings.ACTION_APPLICATION_DETAILS_SETTINGS` for our own package. */
  object AppDetails : SettingsTarget()

  /** `Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS` (the list screen; needs no permission). */
  object BatteryOptimizationList : SettingsTarget()
}

/**
 * @param targets tried in order; empty means the step has no deep link (a Recents gesture,
 * for example) and `openOemSettings` resolves false.
 */
data class OemStep(val targets: List<SettingsTarget>)

object OemSettingsCatalog {
  fun vendorFor(manufacturer: String?, brand: String? = null): OemVendor {
    val names = listOfNotNull(manufacturer, brand).map { it.trim().lowercase() }
    fun any(vararg keys: String) = names.any { name -> keys.any { name.contains(it) } }
    return when {
      any("xiaomi", "redmi", "poco") -> OemVendor.XIAOMI
      any("samsung") -> OemVendor.SAMSUNG
      // OnePlus before Oppo: OxygenOS devices can report an Oppo-family brand string.
      any("oneplus") -> OemVendor.ONEPLUS
      any("oppo", "realme") -> OemVendor.OPPO
      any("vivo", "iqoo") -> OemVendor.VIVO
      else -> OemVendor.GENERIC
    }
  }

  private val stockBattery = listOf(SettingsTarget.AppDetails, SettingsTarget.BatteryOptimizationList)

  private val steps: Map<OemVendor, List<OemStep>> = mapOf(
    OemVendor.XIAOMI to listOf(
      // 0: "Open Security -> Autostart -> Enable".
      OemStep(
        listOf(
          SettingsTarget.Component("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"),
          SettingsTarget.AppDetails,
        ),
      ),
      // 1: "Set Battery Saver ... to 'No restrictions'".
      OemStep(
        listOf(
          SettingsTarget.Component(
            "com.miui.powerkeeper",
            "com.miui.powerkeeper.ui.HiddenAppsConfigActivity",
            packageExtraKeys = listOf("package_name"),
          ),
        ) + stockBattery,
      ),
      // 2: "Open Recents and tap the padlock": a gesture, no screen to open.
      OemStep(emptyList()),
    ),
    OemVendor.SAMSUNG to listOf(
      // 0: "Settings -> Apps -> app -> Battery -> Unrestricted".
      OemStep(stockBattery),
      // 1: "Battery & Device Care -> Background usage limits -> Never sleeping apps".
      OemStep(
        listOf(
          SettingsTarget.Component("com.samsung.android.lool", "com.samsung.android.sm.battery.ui.BatteryActivity"),
          SettingsTarget.Component("com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"),
          SettingsTarget.Component("com.samsung.android.sm", "com.samsung.android.sm.ui.battery.BatteryActivity"),
          SettingsTarget.BatteryOptimizationList,
        ),
      ),
    ),
    OemVendor.OPPO to listOf(
      // 0: "Allow background activity" and "Allow Auto Start-up".
      OemStep(
        listOf(
          SettingsTarget.Component("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"),
          SettingsTarget.Component("com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"),
          SettingsTarget.Component("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"),
          SettingsTarget.AppDetails,
        ),
      ),
      // 1: "Turn off 'Background freeze'" (the Recents pin half of the step is a gesture).
      OemStep(stockBattery),
    ),
    OemVendor.VIVO to listOf(
      // 0: "Battery -> Allow high background power consumption".
      OemStep(
        listOf(
          SettingsTarget.Component("com.vivo.abe", "com.vivo.applicationbehaviorengine.ui.ExcessivePowerManagerActivity"),
          SettingsTarget.Component("com.iqoo.powersaving", "com.iqoo.powersaving.PowerSavingManagerActivity"),
        ) + stockBattery,
      ),
      // 1: "Enable Autostart".
      OemStep(
        listOf(
          SettingsTarget.Component("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"),
          SettingsTarget.Component("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.BgStartUpManager"),
          SettingsTarget.Component("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity"),
          SettingsTarget.AppDetails,
        ),
      ),
    ),
    OemVendor.ONEPLUS to listOf(
      // 0: "battery optimization to 'Don't optimize' and allow background activity".
      OemStep(listOf(SettingsTarget.BatteryOptimizationList, SettingsTarget.AppDetails)),
      // 1: "Lock in Recents": a gesture, no screen to open.
      OemStep(emptyList()),
    ),
    OemVendor.GENERIC to listOf(
      // 0: "Set Battery usage ... to 'Unrestricted'".
      OemStep(stockBattery),
    ),
  )

  fun stepsFor(vendor: OemVendor): List<OemStep> = steps.getValue(vendor)

  /** Null when [stepIndex] is out of range for the vendor. */
  fun step(vendor: OemVendor, stepIndex: Int): OemStep? = stepsFor(vendor).getOrNull(stepIndex)
}
