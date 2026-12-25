import ExpoModulesCore
import Foundation
import WidgetKit

/// Argument of `syncState`, mirrors `WidgetState` in WidgetBridge.ts.
struct TattvaWidgetStateRecord: Record {
  @Field var wordmark: String = ""
  @Field var totalSavedLabel: String = ""
  @Field var todaySavedLabel: String = ""
  @Field var quickLogHabitId: String?
  @Field var quickLogHabitTitle: String?
  @Field var quickLogButtonLabel: String = ""
}

/// Native module `TattvaWidget`: the app side of the WidgetKit extension in `targets/TattvaWidget`.
///
/// Rejection codes: `E_APP_GROUP`.
public final class TattvaWidgetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TattvaWidget")

    AsyncFunction("syncState") { (state: TattvaWidgetStateRecord) -> Void in
      guard TattvaAppGroupStore.isAvailable else {
        throw Exception(
          name: "E_APP_GROUP",
          description: "The shared App Group container is not available to this build.",
          code: "E_APP_GROUP"
        )
      }
      try TattvaAppGroupStore.setWidgetState(
        TattvaWidgetState(
          wordmark: state.wordmark,
          totalSavedLabel: state.totalSavedLabel,
          todaySavedLabel: state.todaySavedLabel,
          quickLogHabitId: state.quickLogHabitId,
          quickLogHabitTitle: state.quickLogHabitTitle,
          quickLogButtonLabel: state.quickLogButtonLabel,
          syncedAtMs: TattvaAppGroupStore.nowMs()
        )
      )
      WidgetCenter.shared.reloadAllTimelines()
    }

    // Returns the widget's quick-log taps oldest first and removes them from the App Group.
    AsyncFunction("drainPendingLogs") { () -> [[String: Any]] in
      let logs = TattvaAppGroupStore.drainPendingLogs()
      if !logs.isEmpty {
        // The widget shows a check mark while taps are waiting; refresh it.
        WidgetCenter.shared.reloadAllTimelines()
      }
      return logs.map { log -> [String: Any] in
        return [
          "habitId": log.habitId,
          "timestampMs": log.timestampMs,
        ]
      }
    }
  }
}
