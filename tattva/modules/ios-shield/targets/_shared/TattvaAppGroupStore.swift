import Foundation

/// Copy shown on the shield and in the "swap" notification. Written by the app from `ShieldCopy`.
struct TattvaOverlayCopy: Codable, Equatable {
  var title: String
  var body: String
  var primaryButton: String

  /// Used only until the app has stored its own copy.
  static let fallback = TattvaOverlayCopy(
    title: "Taत्त्व Shield Active",
    body: "Tap to swap this urge for a good habit.",
    primaryButton: "Swap Habit"
  )
}

/// Display state the app pushes to the widget. Labels are already formatted in JS.
struct TattvaWidgetState: Codable, Equatable {
  var wordmark: String
  var totalSavedLabel: String
  var todaySavedLabel: String
  var quickLogHabitId: String?
  var quickLogHabitTitle: String?
  var quickLogButtonLabel: String
  /// Stamped natively on every sync so the widget can drop a stale "today" label after midnight.
  var syncedAtMs: Double
}

/// One tap on the widget's quick-log button, waiting for the app to drain it.
struct TattvaPendingLog: Equatable {
  var habitId: String
  var timestampMs: Double
}

/// All reads and writes of the App Group `UserDefaults` suite go through here.
enum TattvaAppGroupStore {
  static let defaults: UserDefaults? = UserDefaults(suiteName: TattvaShared.appGroupIdentifier)

  /// False when the running target is not entitled to the App Group. `UserDefaults(suiteName:)`
  /// still returns an object in that case, but nothing written to it is shared.
  static var isAvailable: Bool {
    let container = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: TattvaShared.appGroupIdentifier
    )
    return container != nil && defaults != nil
  }

  static func nowMs() -> Double {
    return (Date().timeIntervalSince1970 * 1000).rounded()
  }

  // MARK: - Shield

  static var isBlockingEnabled: Bool {
    return defaults?.bool(forKey: TattvaShared.DefaultsKey.blockingEnabled) ?? false
  }

  static func setBlockingEnabled(_ enabled: Bool) {
    defaults?.set(enabled, forKey: TattvaShared.DefaultsKey.blockingEnabled)
  }

  static func selectionData() -> Data? {
    return defaults?.data(forKey: TattvaShared.DefaultsKey.selection)
  }

  static func setSelectionData(_ data: Data) {
    defaults?.set(data, forKey: TattvaShared.DefaultsKey.selection)
  }

  static func lastHeartbeatMs() -> Double? {
    return defaults?.object(forKey: TattvaShared.DefaultsKey.lastHeartbeatMs) as? Double
  }

  static func writeHeartbeat() {
    defaults?.set(nowMs(), forKey: TattvaShared.DefaultsKey.lastHeartbeatMs)
  }

  static func overlayCopy() -> TattvaOverlayCopy? {
    guard let data = defaults?.data(forKey: TattvaShared.DefaultsKey.overlayCopy) else {
      return nil
    }
    return try? JSONDecoder().decode(TattvaOverlayCopy.self, from: data)
  }

  static func setOverlayCopy(_ copy: TattvaOverlayCopy) throws {
    let data = try JSONEncoder().encode(copy)
    defaults?.set(data, forKey: TattvaShared.DefaultsKey.overlayCopy)
  }

  // MARK: - Widget

  static func widgetState() -> TattvaWidgetState? {
    guard let data = defaults?.data(forKey: TattvaShared.DefaultsKey.widgetState) else {
      return nil
    }
    return try? JSONDecoder().decode(TattvaWidgetState.self, from: data)
  }

  static func setWidgetState(_ state: TattvaWidgetState) throws {
    let data = try JSONEncoder().encode(state)
    defaults?.set(data, forKey: TattvaShared.DefaultsKey.widgetState)
  }

  /// Each tap gets its own key, so the widget and the app never read-modify-write the same value.
  static func appendPendingLog(habitId: String) {
    let key = TattvaShared.DefaultsKey.pendingLogPrefix + UUID().uuidString
    let entry: [String: Any] = ["habitId": habitId, "timestampMs": nowMs()]
    defaults?.set(entry, forKey: key)
  }

  static func pendingLogCount() -> Int {
    guard let defaults = defaults else {
      return 0
    }
    return defaults.dictionaryRepresentation().keys
      .filter { $0.hasPrefix(TattvaShared.DefaultsKey.pendingLogPrefix) }
      .count
  }

  /// Returns the recorded taps oldest first and removes exactly the keys it read.
  static func drainPendingLogs() -> [TattvaPendingLog] {
    guard let defaults = defaults else {
      return []
    }
    var logs: [TattvaPendingLog] = []
    for (key, value) in defaults.dictionaryRepresentation()
    where key.hasPrefix(TattvaShared.DefaultsKey.pendingLogPrefix) {
      if let entry = value as? [String: Any],
        let habitId = entry["habitId"] as? String,
        let timestampMs = entry["timestampMs"] as? Double {
        logs.append(TattvaPendingLog(habitId: habitId, timestampMs: timestampMs))
      }
      defaults.removeObject(forKey: key)
    }
    return logs.sorted { $0.timestampMs < $1.timestampMs }
  }
}
