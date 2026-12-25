package app.tattva.shield.widget

import android.content.Context
import app.tattva.shield.config.ShieldFiles
import app.tattva.shield.storage.AtomicTextFile
import app.tattva.shield.storage.PendingLogFile
import java.io.File
import org.json.JSONException
import org.json.JSONObject

/** Mirrors `WidgetState` in WidgetBridge.ts. */
data class WidgetState(
  val wordmark: String,
  val totalSavedLabel: String,
  val todaySavedLabel: String,
  val quickLogHabitId: String?,
  val quickLogHabitTitle: String?,
  val quickLogButtonLabel: String,
) {
  fun toJson(): String = JSONObject()
    .put("wordmark", wordmark)
    .put("totalSavedLabel", totalSavedLabel)
    .put("todaySavedLabel", todaySavedLabel)
    .put("quickLogHabitId", quickLogHabitId ?: JSONObject.NULL)
    .put("quickLogHabitTitle", quickLogHabitTitle ?: JSONObject.NULL)
    .put("quickLogButtonLabel", quickLogButtonLabel)
    .toString()

  companion object {
    fun fromJson(text: String?): WidgetState? {
      if (text.isNullOrBlank()) return null
      return try {
        val json = JSONObject(text)
        WidgetState(
          wordmark = json.optString("wordmark"),
          totalSavedLabel = json.optString("totalSavedLabel"),
          todaySavedLabel = json.optString("todaySavedLabel"),
          quickLogHabitId = if (json.isNull("quickLogHabitId")) null else json.optString("quickLogHabitId").takeIf { it.isNotEmpty() },
          quickLogHabitTitle = if (json.isNull("quickLogHabitTitle")) null else json.optString("quickLogHabitTitle"),
          quickLogButtonLabel = json.optString("quickLogButtonLabel"),
        )
      } catch (_: JSONException) {
        null
      }
    }
  }
}

/**
 * Widget data shared by the main process (the Expo module writes the display state and
 * drains taps) and the `:widget` process (the provider reads the state and appends taps).
 * State: atomic file with one writer. Taps: OS-file-locked queue with two writers.
 */
class WidgetStore(context: Context) {
  private val dir = ShieldFiles.dir(context.applicationContext)
  private val stateFile = AtomicTextFile(File(dir, "widget_state.json"))
  val pendingLogs = PendingLogFile(File(dir, "widget_pending.log"))

  fun readState(): WidgetState? = WidgetState.fromJson(stateFile.read())

  fun writeState(state: WidgetState) = stateFile.write(state.toJson())
}
