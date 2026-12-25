import DeviceActivity
import Foundation

/// Heartbeat for the Shield. The app arms one repeating daily schedule per window
/// (`TattvaHeartbeatSchedule` in the pod); the system calls this extension when a window starts or
/// ends while the device is in use. Each call proves the monitor is alive and puts the shields back
/// in case anything cleared them.
///
/// The class name is fixed by `NSExtensionPrincipalClass` in Info.plist.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    beat()
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    beat()
  }

  private func beat() {
    TattvaAppGroupStore.writeHeartbeat()
    TattvaShieldApplier.applyFromStore()
  }
}
