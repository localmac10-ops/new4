import ExpoModulesCore
import Foundation
import UIKit

/// Native module `TattvaDevice`: feeds `DeviceCapabilitySnapshot` in
/// `src/core/motion/DeviceTierResolver.ts`.
public final class TattvaDeviceModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TattvaDevice")

    AsyncFunction("getCapabilitySnapshot") { (promise: Promise) in
      Task { @MainActor in
        promise.resolve(TattvaDeviceModule.snapshot())
      }
    }
  }

  /// `DeviceCapabilitySnapshot`. Screen, application and accessibility state are main-actor APIs.
  @MainActor
  private static func snapshot() -> [String: Any] {
    let processInfo = ProcessInfo.processInfo
    return [
      "platform": "ios",
      "isLowRamDevice": isLowRamDevice(processInfo.physicalMemory),
      "androidMediaPerformanceClass": 0,
      "maxRefreshRateHz": UIScreen.main.maximumFramesPerSecond,
      "thermalState": thermalStateString(processInfo.thermalState),
      "lowPowerModeEnabled": processInfo.isLowPowerModeEnabled,
      "prefersReducedResourceUsage": systemPrefersReducedResourceUsage(),
      "reduceMotionEnabled": UIAccessibility.isReduceMotionEnabled,
      "reduceTransparencyEnabled": UIAccessibility.isReduceTransparencyEnabled,
    ]
  }

  /// "Under 4 GB" by the device's nominal size. `physicalMemory` reports a little less than the
  /// advertised amount (a 4 GB iPhone reports under 4 GiB), so the value is rounded to whole
  /// gigabytes first: 3 GB devices are low-RAM, 4 GB devices are not.
  private static func isLowRamDevice(_ physicalMemory: UInt64) -> Bool {
    let bytesPerGigabyte = 1_073_741_824.0
    let nominalGigabytes = (Double(physicalMemory) / bytesPerGigabyte).rounded()
    return nominalGigabytes < 4
  }

  private static func thermalStateString(_ state: ProcessInfo.ThermalState) -> String {
    switch state {
    case .nominal:
      return "nominal"
    case .fair:
      return "fair"
    case .serious:
      return "serious"
    case .critical:
      return "critical"
    @unknown default:
      return "nominal"
    }
  }

  /// `UIApplication.systemPrefersReducedResourceUsage` exists from iOS 27.0 (Apple's UIKit
  /// documentation). It is read by name so this file also compiles with an SDK older than iOS 27;
  /// on iOS 17 to 26 the selector is absent and the answer is `false`.
  @MainActor
  private static func systemPrefersReducedResourceUsage() -> Bool {
    let key = "systemPrefersReducedResourceUsage"
    let application = UIApplication.shared
    guard application.responds(to: NSSelectorFromString(key)) else {
      return false
    }
    return (application.value(forKey: key) as? Bool) ?? false
  }
}
