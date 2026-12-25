import Foundation

/// Identifiers shared by the app-side Expo modules (pod `TattvaShield`) and every extension target.
///
/// This file is compiled into the pod, the main app target and all four extensions, so it must stay
/// Foundation-only. It is the single place where the App Group, the UserDefaults keys, the deep link
/// and the DeviceActivity names are defined.
enum TattvaShared {
  // MARK: - Identity

  /// Bundle identifier of the containing app, whichever process this runs in.
  ///
  /// An extension lives at `<App>.app/PlugIns/<Extension>.appex`, so its host app is two levels up.
  /// If that bundle cannot be read, the last component of the extension's own identifier is dropped
  /// (every target config in `targets/` uses `bundleIdentifier: ".<suffix>"`).
  static let hostBundleIdentifier: String = {
    let bundle = Bundle.main
    guard bundle.bundleURL.pathExtension == "appex" else {
      return bundle.bundleIdentifier ?? ""
    }
    let appURL = bundle.bundleURL.deletingLastPathComponent().deletingLastPathComponent()
    if let hostIdentifier = Bundle(url: appURL)?.bundleIdentifier {
      return hostIdentifier
    }
    let ownIdentifier = bundle.bundleIdentifier ?? ""
    guard let lastDot = ownIdentifier.lastIndex(of: ".") else {
      return ownIdentifier
    }
    return String(ownIdentifier[..<lastDot])
  }()

  /// Mirrors `APP_GROUP = \`group.${IOS_BUNDLE_ID}\`` in `app.config.ts`.
  /// `targets/target-common.js` fails prebuild if the app's first App Group stops following this rule.
  static let appGroupIdentifier: String = "group." + hostBundleIdentifier

  // MARK: - Deep link

  /// `scheme: "tattva"` in `app.config.ts`. Carried in the notification the ShieldAction extension posts.
  static let shieldSwapDeepLink = "tattva://swap?source=shield"

  /// Reusing one identifier means a newer shield tap replaces the older notification.
  static let shieldSwapNotificationIdentifier = "tattva.shield.swap"

  // MARK: - DeviceActivity heartbeat

  /// One repeating daily schedule per window. The monitor extension is called when a window starts
  /// or ends while the device is in use.
  static let heartbeatWindowStartHours = [0, 6, 12, 18]
  static let heartbeatWindowLengthHours = 6

  static func heartbeatActivityName(startHour: Int) -> String {
    return "tattva.heartbeat.\(startHour)"
  }

  // MARK: - Web

  /// Host names blocked through `ManagedSettingsStore.webContent`. ManagedSettings filters whole
  /// domains only, so `youtube.com/shorts` and `instagram.com/reels` cannot be expressed here
  /// without blocking all of YouTube and Instagram on the web.
  static let blockedShortFormWebDomains = ["tiktok.com", "www.tiktok.com", "m.tiktok.com"]

  // MARK: - Widget

  static let ledgerWidgetKind = "TattvaLedgerWidget"

  /// Shown only before the app has synced a state (widget gallery, first install).
  static let fallbackWordmark = "Taत्त्व"

  // MARK: - UserDefaults keys in the App Group suite

  enum DefaultsKey {
    /// `Data`: JSON-encoded `FamilyActivitySelection`.
    static let selection = "shield.selection.v1"
    /// `Bool`: the user wants blocking on.
    static let blockingEnabled = "shield.blockingEnabled"
    /// `Double`: epoch milliseconds, written by the DeviceActivityMonitor extension.
    static let lastHeartbeatMs = "shield.lastHeartbeatMs"
    /// `Data`: JSON-encoded `TattvaOverlayCopy`.
    static let overlayCopy = "shield.overlayCopy.v1"
    /// `Data`: JSON-encoded `TattvaWidgetState`.
    static let widgetState = "widget.state.v1"
    /// Prefix of one key per widget tap; the value is `["habitId": String, "timestampMs": Double]`.
    static let pendingLogPrefix = "widget.pendingLog."
  }
}
