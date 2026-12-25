import ExpoModulesCore
import FamilyControls
import SwiftUI
import UIKit

/// Argument of `setOverlayContext`, mirrors `ShieldOverlayContext` in ShieldBridge.ts.
struct TattvaOverlayContextRecord: Record {
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var primaryButton: String = ""
}

/// Native module `TattvaShield`: the iOS half of `ShieldNativeModule` in
/// `src/services/native-bridge/ShieldBridge.ts`.
///
/// Rejection codes: `E_UNSUPPORTED`, `E_NOT_AUTHORIZED`, `E_AUTHORIZATION_FAILED`, `E_APP_GROUP`,
/// `E_MONITOR_FAILED`, `E_NO_VIEW_CONTROLLER`, `E_PICKER_IN_PROGRESS`, `E_SELECTION_SAVE_FAILED`.
public final class TattvaShieldModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TattvaShield")

    AsyncFunction("getStatus") { () -> [String: Any] in
      return TattvaShieldModule.statusPayload()
    }

    AsyncFunction("requestAuthorization") { (promise: Promise) in
      Task {
        do {
          try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
          promise.resolve("approved")
        } catch {
          // Declining the system prompt also arrives here, so the status decides the answer.
          // Only a request that left nothing decided is reported as a failure.
          let status = AuthorizationCenter.shared.authorizationStatus
          if status == .notDetermined {
            promise.reject(
              "E_AUTHORIZATION_FAILED",
              "Screen Time authorization was not granted: \(error.localizedDescription)"
            )
          } else {
            promise.resolve(TattvaShieldModule.authorizationString(status))
          }
        }
      }
    }

    // Android Play-policy step. iOS has the system Screen Time prompt instead.
    AsyncFunction("setProminentDisclosureAccepted") { (_: Bool) -> Void in
      return
    }

    AsyncFunction("presentActivityPicker") { (promise: Promise) in
      let utilities = self.appContext?.utilities
      Task { @MainActor in
        TattvaShieldModule.presentPicker(
          from: utilities?.currentViewController(),
          promise: promise
        )
      }
    }

    AsyncFunction("setAndroidFeedRules") { (_: [String: Any]) -> Void in
      throw TattvaShieldModule.exception(
        "E_UNSUPPORTED",
        "setAndroidFeedRules is Android-only. On iOS the selection comes from presentActivityPicker."
      )
    }

    AsyncFunction("setBlockingEnabled") { (enabled: Bool) -> Void in
      guard enabled else {
        TattvaAppGroupStore.setBlockingEnabled(false)
        TattvaShieldApplier.clear()
        TattvaHeartbeatSchedule.disarm()
        return
      }

      guard AuthorizationCenter.shared.authorizationStatus == .approved else {
        throw TattvaShieldModule.exception(
          "E_NOT_AUTHORIZED",
          "Screen Time access has not been approved."
        )
      }
      guard TattvaAppGroupStore.isAvailable else {
        throw TattvaShieldModule.appGroupException()
      }

      TattvaAppGroupStore.setBlockingEnabled(true)
      TattvaShieldApplier.applyFromStore()
      try TattvaShieldModule.armHeartbeat()
    }

    AsyncFunction("setOverlayContext") { (context: TattvaOverlayContextRecord) -> Void in
      guard TattvaAppGroupStore.isAvailable else {
        throw TattvaShieldModule.appGroupException()
      }
      try TattvaAppGroupStore.setOverlayCopy(
        TattvaOverlayCopy(
          title: context.title,
          body: context.body,
          primaryButton: context.primaryButton
        )
      )
    }

    AsyncFunction("getOemVendor") { () -> String in
      return "generic"
    }

    AsyncFunction("openOemSettings") { (_: Int) -> Bool in
      return false
    }

    AsyncFunction("repair") { () -> [String: Any] in
      let approved = AuthorizationCenter.shared.authorizationStatus == .approved
      if approved && TattvaAppGroupStore.isAvailable && TattvaAppGroupStore.isBlockingEnabled {
        TattvaShieldApplier.applyFromStore()
        try TattvaShieldModule.armHeartbeat()
      }
      return TattvaShieldModule.statusPayload()
    }
  }

  // MARK: - Helpers

  private static func authorizationString(_ status: FamilyControls.AuthorizationStatus) -> String {
    switch status {
    case .approved:
      return "approved"
    case .denied:
      return "denied"
    case .notDetermined:
      return "not_determined"
    @unknown default:
      return "not_determined"
    }
  }

  /// `ShieldStatus` in ShieldBridge.ts.
  private static func statusPayload() -> [String: Any] {
    let status = AuthorizationCenter.shared.authorizationStatus
    let blockingActive = status == .approved
      && TattvaAppGroupStore.isBlockingEnabled
      && TattvaShieldApplier.hasActiveRules

    var payload: [String: Any] = [
      "authorization": authorizationString(status),
      "blockingActive": blockingActive,
      // There is no Play-policy disclosure on iOS, so nothing is ever pending.
      "prominentDisclosureAccepted": true,
    ]
    if let lastHeartbeatMs = TattvaAppGroupStore.lastHeartbeatMs() {
      payload["lastHeartbeatMs"] = lastHeartbeatMs
    } else {
      payload["lastHeartbeatMs"] = NSNull()
    }
    return payload
  }

  /// `IosSelectionSummary` in ShieldBridge.ts.
  private static func selectionSummary(_ selection: FamilyActivitySelection) -> [String: Any] {
    return [
      "applicationCount": selection.applicationTokens.count,
      "categoryCount": selection.categoryTokens.count,
      "webDomainCount": selection.webDomainTokens.count,
    ]
  }

  /// Presents the system app picker as a sheet. All UIKit and SwiftUI work stays on the main actor.
  @MainActor
  private static func presentPicker(from presenter: UIViewController?, promise: Promise) {
    guard AuthorizationCenter.shared.authorizationStatus == .approved else {
      promise.reject("E_NOT_AUTHORIZED", "Screen Time access has not been approved.")
      return
    }
    guard TattvaAppGroupStore.isAvailable else {
      promise.reject(appGroupException())
      return
    }
    guard let presenter = presenter else {
      promise.reject(
        "E_NO_VIEW_CONTROLLER",
        "There is no view controller to present the app picker from."
      )
      return
    }
    guard !(presenter is UIHostingController<TattvaActivityPickerScreen>) else {
      promise.reject("E_PICKER_IN_PROGRESS", "The app picker is already on screen.")
      return
    }

    let hostReference = TattvaWeakViewController()
    let screen = TattvaActivityPickerScreen(
      initialSelection: TattvaShieldApplier.loadSelection() ?? FamilyActivitySelection()
    ) { picked in
      // A second tap while the sheet is animating away must not settle the promise twice.
      guard !hostReference.didFinish else {
        return
      }
      hostReference.didFinish = true

      let finish = {
        TattvaShieldModule.finishPicker(picked: picked, promise: promise)
      }
      if let host = hostReference.controller {
        host.dismiss(animated: true, completion: finish)
      } else {
        finish()
      }
    }

    let host = UIHostingController(rootView: screen)
    // Cancel and Done are the only ways out, so the promise always settles.
    host.isModalInPresentation = true
    host.overrideUserInterfaceStyle = .dark
    hostReference.controller = host
    presenter.present(host, animated: true)
  }

  /// Done saves the new selection and refreshes live shields. Cancel keeps what was saved before.
  /// Either way the promise resolves with the counts of the selection now in force.
  private static func finishPicker(picked: FamilyActivitySelection?, promise: Promise) {
    if let picked = picked {
      do {
        try TattvaShieldApplier.saveSelection(picked)
      } catch {
        promise.reject("E_SELECTION_SAVE_FAILED", "The selection could not be saved.")
        return
      }
      TattvaShieldApplier.applyFromStore()
    }
    let current = TattvaShieldApplier.loadSelection() ?? FamilyActivitySelection()
    promise.resolve(selectionSummary(current))
  }

  private static func armHeartbeat() throws {
    do {
      try TattvaHeartbeatSchedule.arm()
    } catch {
      throw exception(
        "E_MONITOR_FAILED",
        "Shields are applied, but the heartbeat monitor could not be scheduled."
      )
    }
  }

  private static func appGroupException() -> Exception {
    return exception(
      "E_APP_GROUP",
      "The shared App Group container is not available to this build."
    )
  }

  private static func exception(_ code: String, _ message: String) -> Exception {
    return Exception(name: code, description: message, code: code)
  }
}

/// Lets the picker's completion closure reach the controller that hosts it without retaining it.
private final class TattvaWeakViewController {
  weak var controller: UIViewController?
  var didFinish = false
}
