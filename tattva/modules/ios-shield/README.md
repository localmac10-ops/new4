# ios-shield

The iOS native side of Tattva: a local Expo module (four JS-facing modules in one pod) plus four
app extensions.

**Status: never compiled.** This was written on Linux with no Xcode or Swift toolchain. Every
Swift file parses, the target configs load, and `expo prebuild -p ios` with
`@bacons/apple-targets@5.0.0` generates a project with the four extension targets from this
folder. Nothing has been type-checked, linked, signed or run. Expect a first Xcode build to need
fixes.

## Pieces

| Piece | Where | What it does |
| --- | --- | --- |
| `TattvaShield` module | `ios/TattvaShieldModule.swift` | Implements `ShieldNativeModule` (ShieldBridge.ts): Screen Time authorization, app picker, shields on/off, overlay copy, status, repair. |
| `TattvaDevice` module | `ios/TattvaDeviceModule.swift` | `getCapabilitySnapshot()` for the motion tier resolver. |
| `TattvaWidget` module | `ios/TattvaWidgetModule.swift` | `syncState()` and `drainPendingLogs()` for the widget. |
| `TattvaCloudBackup` module | `ios/TattvaCloudBackupModule.swift` | One encrypted blob in the user's private CloudKit database. |
| Shared constants and store | `targets/_shared/` | App Group id, UserDefaults keys, deep link, DeviceActivity names. Compiled into the pod, the app and every extension. |
| Shield applier | `targets/TattvaActivityMonitor/TattvaShieldApplier.swift` | Saved selection to `ManagedSettingsStore`. Compiled into the pod and the monitor extension. |
| `TattvaShieldConfig` | `targets/TattvaShieldConfig/` | ShieldConfiguration extension: obsidian block screen with the stored copy. |
| `TattvaShieldAction` | `targets/TattvaShieldAction/` | ShieldAction extension: posts the "swap" notification, closes the shielded app. |
| `TattvaActivityMonitor` | `targets/TattvaActivityMonitor/` | DeviceActivityMonitor extension: heartbeat, re-applies shields. |
| `TattvaWidget` | `targets/TattvaWidget/` | WidgetKit extension: `systemSmall`, `accessoryRectangular`, `accessoryCircular`, one tap to start a habit swap. |

`TattvaShield.podspec` sits at the module root instead of `ios/` because CocoaPods only compiles
files below the podspec's directory, and the pod must compile the files it shares with the
extensions. `expo-module.config.json` points autolinking at it with `apple.podspecPath`.

## Wiring it into the app

1. Add the dev dependency `@bacons/apple-targets@5.0.0`.
2. Add this plugin entry to `app.config.ts`:
   ```ts
   ["@bacons/apple-targets", { root: "./modules/ios-shield/targets" }]
   ```
3. Set `ios.appleTeamId` in `app.config.ts`. The plugin warns without it and signing will fail.
4. Handle the shield notification in JS: on a notification response whose `data.url` is
   `tattva://swap?source=shield`, open that URL. The Shield "swap" button only works after the
   user has granted notification permission.
5. Run `npx expo prebuild -p ios`. The module itself is autolinked from `modules/`; nothing goes in
   `package.json` for it.

Prebuild writes `targets/TattvaWidget/Assets.xcassets` (the `$accent` and `$widgetBackground`
colours from the target config). It is regenerated every time and ignored by `.gitignore` here.

## The App Group stays in sync by rule

`app.config.ts` defines the group as `group.<ios.bundleIdentifier>`. Swift derives the same string
at runtime from the host app's bundle identifier (`TattvaShared.appGroupIdentifier`), so no
identifier is typed in native code and changing the placeholder bundle id needs no change here.
The target configs copy the group from the Expo config, and `targets/target-common.js` stops
prebuild if the first App Group no longer follows the rule. The extensions' bundle identifiers are
the app's plus `.shieldconfig`, `.shieldaction`, `.activitymonitor` and `.widget`.

## Apple setup

- **Family Controls (Distribution)** entitlement: request it from Apple for the app's bundle id and
  for each of `.shieldconfig`, `.shieldaction` and `.activitymonitor`. Development builds on your
  own devices work with the development entitlement; TestFlight and App Store builds do not.
- **App Group** `group.<bundle id>`: register it and enable it on all five App IDs (app and four
  extensions).
- **iCloud**: enable the CloudKit capability on the app's App ID with container
  `iCloud.<bundle id>`. After the first development upload, deploy the `TattvaBackup` record type
  (one asset field, `blob`) to Production in the CloudKit Console.
- **Push/notifications**: no extra capability is needed for the local notification the shield posts.
- Provisioning profiles for all five App IDs (EAS creates them once the team id is set).

## What cannot be verified without a device

- That the code compiles and links, and that every target is signed with its entitlements.
- Screen Time behaviour: the authorization prompt, the picker, shields appearing, the shield
  screen picking up new copy, the monitor extension being called (never in the Simulator).
- Whether `ManagedSettingsStore.webContent.blockedByFilter` blocks `tiktok.com` under individual
  (non-child) authorization, and in which browsers.
- Whether the ShieldAction extension may post a local notification with the app's permission.
- Interactive widget buttons on the Lock Screen, and CloudKit against a real iCloud account.

## Known limits

- **Web blocking is per domain.** ManagedSettings has no path filter, so only `tiktok.com` is
  blocked by name. `youtube.com/shorts` and `instagram.com/reels` are not blocked on the web;
  blocking them would block all of YouTube and Instagram. Sites the user picks in the picker are
  shielded as whole domains.
- **The shield cannot open Tattva.** iOS only lets a shield button close the app or do nothing. The
  primary button posts a notification that carries the deep link, then closes the shielded app.
- **Heartbeat is coarse.** The monitor runs when a six-hour window starts or ends while the phone
  is in use, so `lastHeartbeatMs` can be many hours old on a healthy device, and is `null` until
  the first call.
- **The widget shows what the app last synced.** A widget tap is queued; the app starts the swap
  from that time when it next runs `drainPendingLogs()`. Totals change only once the swap is
  confirmed in the app. The "today" line is hidden after midnight until the next sync.
- **The picker's title and Cancel/Done buttons are English strings in Swift**, not from `ShieldCopy`.
