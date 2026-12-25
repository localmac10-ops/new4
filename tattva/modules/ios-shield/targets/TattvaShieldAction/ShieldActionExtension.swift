import Foundation
import ManagedSettings
import UserNotifications

/// Handles the buttons on the shield.
///
/// A shield action can only answer `.none`, `.close` or `.defer`; iOS gives this extension no way to
/// open the host app. So the primary button posts a local notification that carries the
/// `tattva://swap?source=shield` deep link, then closes the shielded app. The notification banner
/// appears over the Home Screen and tapping it opens Tattva.
///
/// The class name is fixed by `NSExtensionPrincipalClass` in Info.plist.
class ShieldActionExtension: ShieldActionDelegate {
  override func handle(
    action: ShieldAction,
    for application: ApplicationToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    respond(to: action, completionHandler: completionHandler)
  }

  override func handle(
    action: ShieldAction,
    for webDomain: WebDomainToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    respond(to: action, completionHandler: completionHandler)
  }

  override func handle(
    action: ShieldAction,
    for category: ActivityCategoryToken,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    respond(to: action, completionHandler: completionHandler)
  }

  private func respond(
    to action: ShieldAction,
    completionHandler: @escaping (ShieldActionResponse) -> Void
  ) {
    switch action {
    case .primaryButtonPressed:
      postSwapNotification {
        completionHandler(.close)
      }
    case .secondaryButtonPressed:
      completionHandler(.close)
    @unknown default:
      completionHandler(.close)
    }
  }

  /// Uses the notification permission the user granted to the host app. If it was never granted
  /// the request is dropped by the system and the shielded app simply closes.
  private func postSwapNotification(then done: @escaping () -> Void) {
    let copy = TattvaAppGroupStore.overlayCopy() ?? TattvaOverlayCopy.fallback

    let content = UNMutableNotificationContent()
    content.title = copy.title
    content.body = copy.body
    content.sound = .default
    // expo-notifications hands `userInfo` of a local notification to JS as `content.data`.
    content.userInfo = [
      "url": TattvaShared.shieldSwapDeepLink,
      "source": "shield",
    ]

    // A nil trigger delivers immediately.
    let request = UNNotificationRequest(
      identifier: TattvaShared.shieldSwapNotificationIdentifier,
      content: content,
      trigger: nil
    )
    UNUserNotificationCenter.current().add(request) { _ in
      done()
    }
  }
}
