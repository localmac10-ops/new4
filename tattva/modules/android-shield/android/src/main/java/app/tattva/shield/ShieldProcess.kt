package app.tattva.shield

import android.app.Application

/**
 * The module runs three processes:
 *  - the main process (React Native, the Expo modules, WorkManager),
 *  - `:shield` (accessibility service, block screen, foreground service),
 *  - `:widget` (home-screen widget and its quick-log receiver).
 *
 * Android runs `Application.onCreate` in every one of them. The config plugin
 * shipped with this module (`app.plugin.js`) makes `MainApplication.onCreate`
 * return early when [isAuxiliaryProcess] is true, so React Native, Hermes and
 * the Expo lifecycle listeners are never loaded outside the main process.
 */
object ShieldProcess {
  const val SHIELD_SUFFIX = ":shield"
  const val WIDGET_SUFFIX = ":widget"

  @JvmStatic
  fun isAuxiliaryProcess(): Boolean = isAuxiliaryProcessName(Application.getProcessName())

  @JvmStatic
  fun isAuxiliaryProcessName(processName: String?): Boolean =
    processName != null && (processName.endsWith(SHIELD_SUFFIX) || processName.endsWith(WIDGET_SUFFIX))
}
