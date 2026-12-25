package app.tattva.shield

import android.content.Context
import app.tattva.shield.widget.TattvaWidgetRenderer
import app.tattva.shield.widget.WidgetState
import app.tattva.shield.widget.WidgetStore
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/** `WidgetState` in WidgetBridge.ts. */
class WidgetStateRecord : Record {
  @Field var wordmark: String = ""
  @Field var totalSavedLabel: String = ""
  @Field var todaySavedLabel: String = ""
  @Field var quickLogHabitId: String? = null
  @Field var quickLogHabitTitle: String? = null
  @Field var quickLogButtonLabel: String = ""
}

/**
 * JS name `TattvaWidget`. The app pushes a small display state; the widget records
 * taps natively; the app drains them on its next launch.
 */
class TattvaWidgetModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("TattvaWidget")

    AsyncFunction("syncState") { state: WidgetStateRecord ->
      val context = context
      WidgetStore(context).writeState(
        WidgetState(
          wordmark = state.wordmark,
          totalSavedLabel = state.totalSavedLabel,
          todaySavedLabel = state.todaySavedLabel,
          quickLogHabitId = state.quickLogHabitId?.takeIf { it.isNotEmpty() },
          quickLogHabitTitle = state.quickLogHabitTitle,
          quickLogButtonLabel = state.quickLogButtonLabel,
        ),
      )
      TattvaWidgetRenderer.renderAll(context)
    }

    AsyncFunction("drainPendingLogs") {
      val context = context
      val logs = WidgetStore(context).pendingLogs.drain()
      // The check mark on the button means "waiting for the app": clear it now.
      if (logs.isNotEmpty()) TattvaWidgetRenderer.renderAll(context)
      logs.map { mapOf("habitId" to it.habitId, "timestampMs" to it.timestampMs.toDouble()) }
    }
  }
}
