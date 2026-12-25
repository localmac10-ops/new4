import AppIntents
import Foundation

/// Backs the widget's 1-tap button. It runs inside the widget extension, never launches the app, and
/// only appends a pending tap to the App Group. On its next `TattvaWidget.drainPendingLogs()` the app
/// starts the swap from the time of the tap. The tap itself logs nothing.
struct TattvaQuickLogIntent: AppIntent {
  static let title: LocalizedStringResource = "Start habit swap"
  // Only meaningful from the widget, with a habit id the app chose.
  static let isDiscoverable: Bool = false

  @Parameter(title: "Habit")
  var habitId: String

  init() {}

  init(habitId: String) {
    self.habitId = habitId
  }

  func perform() async throws -> some IntentResult {
    TattvaAppGroupStore.appendPendingLog(habitId: habitId)
    // WidgetKit reloads the widget's timeline after the intent returns.
    return .result()
  }
}
