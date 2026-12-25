# Tattva Android module

Local Expo module (Android only) that provides the four native modules the app calls
through `src/services/native-bridge/`: `TattvaShield`, `TattvaDevice`, `TattvaWidget`
and `TattvaCloudBackup`.

**Status.** Builds with the Android Gradle Plugin, and the detection engine is unit-tested.
On an Android 11 emulator the service binds, runs in `:shield`, and passes four cases against a
stand-in app that uses Instagram's package name: the first video plays, the next swipe blocks
(matched by resource ID and by structure alone), and a chat scrolls freely. **It has not run on a
real phone or against the real Instagram, YouTube or TikTok apps.** The list under
[Validate on a real device](#validate-on-a-real-device) is the work still owed.

## What each piece is

| Piece | Where | What it does |
| --- | --- | --- |
| Detection engine | `android/src/main/java/app/tattva/shield/engine/` | Pure Kotlin, no `android.*` imports. Decides "is this the Reels/Shorts/TikTok feed" from an immutable node snapshot, and "block now?" from detections and scroll events. Also holds the selector table, retry policy, health rule, OEM step catalog and device mappings. |
| Storage | `.../shield/storage/` | Pure `java.io`. Atomic text file (temp file, fsync, rename) and an OS-file-locked pending-log queue. |
| Cross-process config | `.../shield/config/` | Main process writes one JSON file in `noBackupFilesDir`, then sends a package-scoped broadcast. `:shield` reads it. No `MODE_MULTI_PROCESS`. |
| `TattvaAccessibilityService` | `.../shield/service/` | Wires Android events to the engine. Runs in `:shield`. `AccessibilityNodeAdapter` is the only code that touches `AccessibilityNodeInfo`; it never reads text or content descriptions. |
| `ShieldBlockActivity` | `.../shield/service/` | Plain-views block screen in `:shield`, background `#0A0A0C`. Copy comes from `setOverlayContext`. Button opens `tattva://swap?source=shield` inside this package. |
| `ShieldForegroundService` | `.../shield/service/` | `specialUse` foreground service that keeps `:shield` in the foreground state while blocking is on. Does no work. |
| Heartbeat | `ShieldHeartbeatWorker.kt`, `ShieldBootReceiver.kt`, `ShieldNotifications.kt` | 30-minute WorkManager check in the main process: service still enabled, service answers a ping, heartbeat fresh. Otherwise posts "Repair Shield". |
| OEM Fix Wizard | `engine/OemSettingsCatalog.kt`, `service/OemSettingsLauncher.kt` | Maps `Build.MANUFACTURER` to a vendor and opens that vendor's settings screen for a wizard step, falling back to stock screens. |
| Widget | `.../shield/widget/`, `res/layout/tattva_widget.xml` | Wordmark, total saved, today saved, one tap to start a habit swap. The tap is recorded natively in `:widget`; on next launch the app starts the swap from the time of the tap. |
| Cloud backup | `.../shield/cloud/DriveAppDataClient.kt`, `TattvaCloudBackupModule.kt` | One opaque blob in Drive `appDataFolder` over REST, scope `drive.appdata` only, token from Google Identity Services. |
| Expo modules | `Tattva*Module.kt` | The JS-facing API. iOS-only functions reject with `E_UNSUPPORTED`; `requestAuthorization` rejects with `E_DISCLOSURE_REQUIRED` until consent is recorded. |
| Config plugin | `app.plugin.js` | Makes `MainApplication.onCreate()` return early in `:shield` and `:widget`, so React Native and Hermes are never loaded there. |

### Processes

| Process | Hosts | Loads React Native |
| --- | --- | --- |
| main | Expo modules, WorkManager, boot receiver | yes |
| `:shield` | accessibility service, block screen, foreground service | no (needs `app.plugin.js`) |
| `:widget` | widget provider, quick-log receiver | no (needs `app.plugin.js`) |

### How a block is decided

A screen counts as a feed only when **all** of these hold: a full-screen vertical pager, a
right-rail stack of action buttons, and no exclusion (a visible text-entry field such as
the DM composer, or a landscape/horizontal player). Each signal is matched by resource ID
from the selector table first, then by structure. After a window change the service
re-checks at +100, +250 and +500 ms, then stops.

- Friend-sent Reel grace **on**: the first video plays; the first swipe of the pager blocks.
- Grace **off**: block as soon as the feed is detected.
- Block = `GLOBAL_ACTION_BACK`, then the block screen about 300 ms later. If the feed is
  detected again within 20 s with no non-feed screen in between, the next block uses
  `GLOBAL_ACTION_HOME`.

### Policy facts you can read in the code

- `packageNames` is exactly `com.instagram.android`, `com.google.android.youtube`,
  `com.zhiliaoapp.musically`. `<queries>` lists the same three. No `QUERY_ALL_PACKAGES`.
- `android:isAccessibilityTool="false"`. Event types: window state, window content, view scrolled.
- The node snapshot type has no text field, so node text cannot reach the engine, a log or disk.
- No class that runs in `:shield` opens a network connection.
- Foreground service type is `specialUse` with a `PROPERTY_SPECIAL_USE_FGS_SUBTYPE` property.
- Nothing is logged anywhere in the module.

## What the app must provide

- `"./modules/android-shield/app.plugin.js"` in `plugins`, and `minSdkVersion` 29.
- Routes for `tattva://swap?source=shield` (block-screen button) and
  `tattva://shield?action=repair` (Repair notification). Both fall back to the launcher intent.
- A runtime request for `POST_NOTIFICATIONS` on Android 13+ (the manifest entry is here).
- Call order: `setProminentDisclosureAccepted(true)` before `requestAuthorization()`;
  `getStatus()` again when the app resumes; `setOverlayContext()` with the ShieldCopy text.
- Google Cloud: an Android OAuth client for the final package name and signing SHA-1,
  the Drive API enabled, and a consent screen with the single scope `drive.appdata`.
  Then build with `EXPO_PUBLIC_TATTVA_DRIVE_BACKUP=1`; without it the app does not offer Drive backup.
- Play Console: the AccessibilityService declaration (with the disclosure video) and the
  `specialUse` foreground-service declaration.

## Checks that run without a device

| Command | What it proves | What it does not |
| --- | --- | --- |
| `tools/jvm-harness/run-offline.sh` | Compiles `engine` + `storage` with no Android jar and runs the JUnit tests, using the jars inside a Gradle distribution (`GRADLE_HOME`, default `/opt/gradle`). No network. | Anything about Android. |
| `gradle -p tools/jvm-harness test` | Same sources and tests through a normal Gradle build. Needs Maven Central for the Kotlin plugin. | Same. |
| `tools/android-compile-check/run.sh <android-all jar>` | Every Kotlin file compiles against real `android.*` API 34 (`org.robolectric:android-all:14-robolectric-10818077`), plus a JSON codec smoke test. | Expo, WorkManager and Play services are **hand-written stubs** in `tools/android-compile-check/stubs/`. No AGP, lint, manifest merge or aapt2. `java.*` resolves against the host JDK. The app builds with compileSdk 37 and Kotlin 2.2. |

The same unit tests also sit in `android/src/test`, where the Android Gradle Plugin will
run them as `testDebugUnitTest`.

## Validate on a real device

### 1. Resource IDs in the selector table

`engine/SelectorTable.kt`. Every ID below was written from recall of public layout dumps.
**None was dumped from a current build.** Each entry covers all version codes
(`0..Long.MAX_VALUE`) because no version boundary has been measured. For each app:
dump the hierarchy (`uiautomator dump` or Layout Inspector) on the feed, the DM thread and
the regular player; record the version code; correct the IDs; split the entry by version
range if they differ; then change its provenance to `VERIFIED_ON_DEVICE`.

| App | Signal | IDs | Provenance |
| --- | --- | --- | --- |
| Instagram | feed pager | `clips_viewer_view_pager`, `clips_swipe_refresh_container` | RECALLED_UNVERIFIED |
| Instagram | action rail (2 of 3 needed) | `like_button`, `comment_button`, `direct_share_button` | RECALLED_UNVERIFIED |
| Instagram | DM composer | `row_thread_composer_edittext`, `row_thread_composer_container` | RECALLED_UNVERIFIED |
| Instagram | landscape player | none | structural rules only |
| YouTube | feed pager | `reel_recycler`, `reel_player_page_container` | RECALLED_UNVERIFIED |
| YouTube | action rail | none (Litho-rendered) | structural rules only |
| YouTube | compose box | none | structural rules only |
| YouTube | landscape player | `watch_player`, `player_fragment_container` | RECALLED_UNVERIFIED |
| TikTok | all four | none (obfuscated names) | STRUCTURAL_ONLY |

If an ID is wrong the detector falls back to structure for that signal. The structural
thresholds (`StructuralTuning`, `EngineTuning`) are also untested against real trees.

### 2. OEM settings screens

`engine/OemSettingsCatalog.kt`. All component names are recalled, not verified, and vary
by OS version. Targets are tried in order; a step with no target returns `false`.

| Vendor | Step | Targets, in order |
| --- | --- | --- |
| Xiaomi / Redmi / POCO | 0 | `com.miui.securitycenter/com.miui.permcenter.autostart.AutoStartManagementActivity`, app details |
| | 1 | `com.miui.powerkeeper/com.miui.powerkeeper.ui.HiddenAppsConfigActivity` (extra `package_name`), app details, battery-optimisation list |
| | 2 | none (Recents padlock is a gesture) |
| Samsung | 0 | app details, battery-optimisation list |
| | 1 | `com.samsung.android.lool/com.samsung.android.sm.battery.ui.BatteryActivity`, `com.samsung.android.lool/com.samsung.android.sm.ui.battery.BatteryActivity`, `com.samsung.android.sm/com.samsung.android.sm.ui.battery.BatteryActivity`, battery-optimisation list |
| Oppo / Realme | 0 | `com.coloros.safecenter/com.coloros.safecenter.permission.startup.StartupAppListActivity`, `com.coloros.safecenter/com.coloros.safecenter.startupapp.StartupAppListActivity`, `com.oppo.safe/com.oppo.safe.permission.startup.StartupAppListActivity`, app details |
| | 1 | app details, battery-optimisation list |
| Vivo / iQOO | 0 | `com.vivo.abe/com.vivo.applicationbehaviorengine.ui.ExcessivePowerManagerActivity`, `com.iqoo.powersaving/com.iqoo.powersaving.PowerSavingManagerActivity`, app details, battery-optimisation list |
| | 1 | `com.vivo.permissionmanager/com.vivo.permissionmanager.activity.BgStartUpManagerActivity`, `com.iqoo.secure/com.iqoo.secure.ui.phoneoptimize.BgStartUpManager`, `com.iqoo.secure/com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity`, app details |
| OnePlus | 0 | battery-optimisation list, app details |
| | 1 | none (Recents lock is a gesture) |
| Generic | 0 | app details, battery-optimisation list |

Also check the vendor mapping itself: what `Build.MANUFACTURER` and `Build.BRAND` report
on Realme, POCO, iQOO and recent OnePlus devices.

### 3. Behaviour checklist

1. **Real build (done 2026-12-25).** `expo prebuild`, then `./gradlew :app:assembleDebug` and
   the module's `testDebugUnitTest` task (autolinking names the project after this
   folder: `:android-shield:testDebugUnitTest`). Confirmed the Kotlin against the real
   Expo, WorkManager and Play services APIs, the manifest merge, and that both
   `androidx.work:work-runtime:2.10.0` and `play-services-auth:21.3.0` resolve.
2. **Process isolation.** With blocking on, `:shield` and `:widget` exist and have not
   loaded `libhermes` / `libreactnative` (check `/proc/<pid>/maps`).
3. **Enabling.** Disclosure, then Accessibility settings opens. The highlight extras
   (`:settings:fragment_args_key`) are an undocumented AOSP convention. Sideloaded builds
   on Android 13+ hit "restricted settings".
4. **Detection matrix, per app and with grace on and off.** Feed opened from its tab, from
   a friend's DM, from a profile grid, from an external link. Must not block: DM thread,
   stories, search, comments sheet with the keyboard up, a normal YouTube video in
   portrait, landscape and fullscreen, TikTok inbox and profile.
5. **Reel opened from a DM.** If Instagram shows a reply field on that screen, the
   compose exclusion applies and nothing is blocked while it is visible. Confirm what the
   first swipe looks like.
6. **Scroll events.** Whether `TYPE_VIEW_SCROLLED` carries a source and deltas for each
   app's pager. The first-swipe rule depends on it.
7. **Block action.** BACK leaves the feed; the block screen appears (background-activity
   launch from an accessibility service) on Android 10 through 16; the 700 ms back guard;
   predictive back; the HOME escalation on TikTok, where BACK may not leave the feed.
8. **Config hand-off.** A rule toggled in the app takes effect in `:shield` at once, and
   again after `:shield` is killed and re-bound.
9. **Foreground service.** Starts from the accessibility service and from boot on
   Android 14+; stops when blocking is turned off; notification text.
10. **Heartbeat after sleep.** Leave the device in Doze overnight with the Shield on. On
    opening the app, `getStatus()` must return a heartbeat a few seconds old (it pings
    the service first), so no "Shield stopped" banner appears. Then force-stop or disable
    the service: `getStatus()` must return a stale heartbeat after its 2 s ping timeout,
    the banner must show, and the 30-minute worker must post "Repair Shield".
11. **`repair()`.** Restarts the foreground service when the service answers; otherwise
    opens Accessibility settings.
12. **Device snapshot.** `MEDIA_PERFORMANCE_CLASS` is 0 on many devices; check what tier
    real mid-range phones land in. Refresh rate, thermal state, reduce-motion flag.
13. **Widget.** Add it on stock, One UI and MIUI launchers; `syncState` redraws it; a tap
    records a log without starting React Native; `drainPendingLogs` returns it once.
14. **Cloud backup.** Consent screen, upload, download, remove, a second device, an
    expired token, and access revoked in the Google account.

## Known limitations and deliberate choices

- **TikTok always waits for the first swipe**, even with grace off, because its feed is
  the launch screen and blocking on sight would make the app unusable.
- **Grace applies to every entry into a feed**, not only to a Reel opened from a DM. The
  engine cannot tell where the user came from.
- **Any visible text-entry field suppresses blocking** on that screen, including the
  comment box. This is the price of never blocking a DM.
- **`authorization` is never `"denied"`** on Android: the system offers no such state.
- **`getStatus()` can take up to 2 s** when the service is enabled but dead, and it runs
  on Expo's single async-function thread.
- **Upload writes a new Drive file, then deletes the older ones.** Two copies exist for a
  moment; a failure in between keeps the previous backup.
- **A rejected token is retried once** by asking Google Identity Services again. The
  module does not call `clearToken`, so a cached revoked token can fail twice.
- **Widget taps are applied on the next app launch.** Until then the button shows a check mark.
- **Native strings duplicate some ShieldCopy text** (`res/values/strings.xml`), because
  code that runs without React Native cannot read the TS registry.
- **The boot receiver runs in the main process**, so a reboot with the Shield on starts
  the app process (not the UI).

## Test build without the blocker

Google Play Protect blocks a phone from installing an app with an accessibility service when the APK comes from a browser, chat app or file manager. For a test APK that installs that way, set `EXPO_PUBLIC_TATTVA_NO_BLOCKER=1` for both `expo prebuild` and the Gradle build. The service is removed from the manifest and the app says the blocker is not in this copy. Gradle does not notice the changed variable, so add `:app:createBundleReleaseJsAndAssets --rerun` when switching between the two variants. Never set it for a store build.

