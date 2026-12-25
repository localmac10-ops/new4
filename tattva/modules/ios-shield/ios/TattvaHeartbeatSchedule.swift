import DeviceActivity
import Foundation

/// Arms the DeviceActivity schedules that drive the heartbeat in the monitor extension
/// (`targets/TattvaActivityMonitor/DeviceActivityMonitorExtension.swift`).
///
/// Four daily-repeating six-hour windows cover the whole day. The extension is called at the start
/// and at the end of each window while the device is in use, so a healthy Shield reports a
/// heartbeat roughly every six hours of use.
enum TattvaHeartbeatSchedule {
  private static var activityNames: [DeviceActivityName] {
    return TattvaShared.heartbeatWindowStartHours.map {
      DeviceActivityName(TattvaShared.heartbeatActivityName(startHour: $0))
    }
  }

  /// Starts (or restarts) monitoring for every window. Throws when DeviceActivity refuses a schedule.
  static func arm() throws {
    let center = DeviceActivityCenter()
    center.stopMonitoring(activityNames)

    for startHour in TattvaShared.heartbeatWindowStartHours {
      let lastHour = startHour + TattvaShared.heartbeatWindowLengthHours - 1
      let schedule = DeviceActivitySchedule(
        intervalStart: DateComponents(hour: startHour, minute: 0),
        intervalEnd: DateComponents(hour: lastHour, minute: 59),
        repeats: true,
        warningTime: nil
      )
      try center.startMonitoring(
        DeviceActivityName(TattvaShared.heartbeatActivityName(startHour: startHour)),
        during: schedule,
        events: [:]
      )
    }
  }

  static func disarm() {
    DeviceActivityCenter().stopMonitoring(activityNames)
  }

  /// True when every heartbeat window is currently being monitored.
  static var isArmed: Bool {
    let monitored = Set(DeviceActivityCenter().activities.map { $0.rawValue })
    return activityNames.allSatisfy { monitored.contains($0.rawValue) }
  }
}
