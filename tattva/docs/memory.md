# memory.md — Persistent Build Memory for Taत्त्व (Tattva)

> **Agent Operating Protocol (Claude Fable 5.2):** Keep this file factual, lean, and append-only in the Session Log. Prune resolved blockers at the end of every sprint so outdated cautions never pile up. State explicit scopes and reasons instead of vague absolute rules.

## 1. Non-Negotiable v1 Invariants

1. **Brand vs. Search Split:** Render **`Taत्त्व`** in all UI, Ledger Cards, icons, and 9:16 share exports. Publish on App Store & Google Play as **`Tattva: Dopamine Detox & Quit`** so global English keyboards find `tattva` immediately.
2. **Signature Mechanic ("Saved Against Burned Cash"):** Every completed replacement good habit or resisted urge MUST log a `ReclaimEvent` and display **`+$X.XX SAVED — Saved against the $Y,YYY/yr you were burning on [vice]`** alongside `minutesReclaimed`.
3. **Cross-Platform Stack (All Phone Tiers):**
   - **Primary:** **React Native (Expo SDK 58 / RN 0.88 New Arch + Hermes V1 + Reanimated 4)** + **decoupled native Kotlin (`modules/android-shield`) and Swift (`modules/ios-shield`)** extensions.
   - **Critical Low-End Android Rule:** Android `AccessibilityService` MUST run in its own lightweight native Kotlin process and **never** boot the JS/Hermes runtime in the background. Avoid `react-native-skia` on Tier 0/1 (or force `opaque={true}` `SurfaceView` on Android—never default `TextureView`).
   - **Reversal Trigger:** Flip to KMP Shared Logic + Native SwiftUI/Compose only if >60% of installs come from 2–3 GB RAM Indian Androids where 2 MB APK / <100 MB PSS is strictly required.
4. **All Hardcoded & Well-Distinguished:** Zero untyped runtime JSON blobs or dynamic string keys for onboarding, copy, tokens, or motion. All 28 screens (`S01..S28`), copy registries (`core/copy/`), color/type tokens (`core/tokens/`), and spring curves (`core/motion/`) are compile-time typed TypeScript modules. Only store pricing/experiments live behind `services/commerce/StorePricingPort.ts`.
5. **Adaptive 60/120fps Motion Floor:** Classify hardware at cold start into `Tier 0` (2–4 GB RAM / `isLowRamDevice` / `MPC <= 30` / thermal `.serious+`), `Tier 1` (mid-range), or `Tier 2` (120Hz flagship). Tier 0 uses opacity + `translationY` only (zero blur/shaders/particles). Honor `isReduceMotionEnabled` (iOS) and `ANIMATOR_DURATION_SCALE == 0f` (Android).
6. **Zero-PII Local-First Privacy:** Encrypted local SQLite (`SQLite3MultipleCiphers`, 256-bit key in Keychain/Keystore) + iOS private CloudKit + Android Google Drive `appDataFolder` (`drive.appdata` non-sensitive scope, client-side encrypted) + `.enc` manual export. Zero developer servers storing user habits.
7. **2026 Store & Policy Compliance:**
   - **iOS:** SPM only (CocoaPods trunk read-only Dec 2, 2026); `FamilyControls` Distribution entitlement on all 4 targets; no pre-use rating prompt (fire only after 3rd `ReclaimEvent`).
   - **Android:** `android:isAccessibilityTool="false"`; standalone Prominent Disclosure dialog + decline path + 5-step Play Console video; `foregroundServiceType="specialUse"` (never `shortService` or `dataSync` on `BOOT_COMPLETED`); **Google Play Billing Library v9** (v7 expired); display full annual price prominently (not divided monthly cost); clear stale AABs from all Play Console testing tracks; 1-tap `Erase All Data` in Vault.

## 2. Canonical Directory Tree (Do Not Drift)

```text
tattva/
├── src/
│   ├── core/
│   │   ├── tokens/           # Colors.ts, Typography.ts, Spacing.ts, TieredSurfaces.ts
│   │   ├── motion/           # MotionSpecs.ts (snappy/gentle/celebration), DeviceTierResolver.ts
│   │   ├── copy/             # OnboardingCopy.ts, LedgerCopy.ts, PaywallCopy.ts, ShieldCopy.ts, TaperCopy.ts, VaultCopy.ts, HabitCatalog.ts, AppCopy.ts
│   │   ├── ui/               # (Session 2) Txt, Buttons, Controls, Surfaces, BreathingRing, Wordmark, haptics
│   │   ├── flags/            # FeatureFlags.ts (On | Off | TierGated)
│   │   └── math/             # LedgerCalculator.ts, TaperPlanner.ts (+ 100% unit tests)
│   ├── features/
│   │   ├── onboarding/       # OnboardingStep.ts (S01..S28), OnboardingNavigator.tsx, steps/S01..S28.tsx
│   │   ├── ledger/           # LedgerHomeScreen.tsx, BurnedVsSavedCard.tsx, ReclaimReceiptModal.tsx, UrgePanicModal.tsx
│   │   ├── shield/           # ShieldTabScreen.tsx, OemFixWizard.tsx, ShieldHealthBanner.tsx
│   │   ├── taper/            # TaperTabScreen.tsx, DailyAllowanceRing.tsx
│   │   ├── paywall/          # (Session 2) PlanPicker.tsx, PaywallGate.tsx
│   │   └── vault/            # VaultTabScreen.tsx, ShareReceiptExporter.tsx, BackupManager.tsx
│   ├── shell/                # (Session 2) AppContext, AppLogic, DeepLinks, MainTabs, MotionProvider. Not `src/app`: Expo treats that name as a router root
│   └── services/
│       ├── storage/          # EncryptedDb.ts, CloudKitSync.ts, DriveAppDataSync.ts
│       ├── commerce/         # StorePricingPort.ts, SuperwallAdapter.ts
│       ├── analytics/        # MixpanelTracker.ts (zero Accessibility data)
│       ├── notifications/    # (Session 2) ReminderSchedule.ts (pure), Reminders.ts
│       └── native-bridge/    # ShieldBridge.ts, WidgetBridge.ts, DeviceCapabilityBridge.ts, CloudBackupBridge.ts
├── modules/
│   ├── ios-shield/           # Swift: FamilyControls, DeviceActivityMonitor, ShieldConfig, WidgetKit
│   └── android-shield/       # Kotlin: AccessibilityService (Reels/Shorts + 1-swipe rule), specialUse FGS, OEM Wizard, AppWidget
└── docs/
    ├── Tattva_PDR_v1.md
    └── memory.md
```

## 3. Hardcoded Contracts & SKUs

- **Motion Constants:** `tattvaSnappy` (`dampingRatio: 1.0, stiffness: 1500`), `tattvaGentle` (`0.85, 300`), `tattvaCelebration` (`0.60, 300` — Tier 1/2 only), `tattvaReduced` (`150ms` opacity crossfade).
- **Ledger Formula Contract:** `annualCashBurn = weeklySpend * 52` (or `dailyScrollHours * 365 * hourlyRate` for `$0`-spend `reels_only`); `lifetimeYearsLost = (dailyScrollHours * 365 * max(10, 80 - age)) / 8760`; one swap `= (annualCashBurn / 365) / usualUsesPerDay` (`reels_only`: `minutes / 60 * hourlyRate`); a day saves at most `annualCashBurn / 365`; a full past day with logged use saves `(annualCashBurn / 365) * (1 - used / usualUsesPerDay)`, which can be negative; days without an answer count swaps only. Full rules: PDR §3.
- **Superwall Placements:** `onboarding_complete`, `paywall_abandon`, `strict_mode_gate`, `widget_pro_tap`, `taper_plan_unlock`, `extra_habit_gate`, `streak_restore_099`, `lapsed_winback`.
- **Store SKUs (iOS StoreKit 2 & Android Play Billing v9):** `tattva_annual_2999_t3d`, `tattva_annual_1499_exit50`, `tattva_monthly_999`, `tattva_lifetime_5999`, `tattva_restore_099`.

## 4. Autonomy & Approval Boundaries (Claude Fable 5.2)

**Execute without asking:**
- Scaffolding, editing, and consolidating TypeScript/Swift/Kotlin modules, unit tests, animations, encrypted SQLite schemas, and `docs/`.
- Running Jest/Vitest, `tsc`, Expo prebuild, Xcode/Gradle local builds, and Baseline Profile checks.
- Updating the Build Checklist and Session Log in this file.

**Ask for explicit confirmation before:**
- Submitting builds, Play Console `AccessibilityService`/`specialUse` declarations, or App Store Connect metadata/pricing changes.
- Launching/scaling live Meta/TikTok ad spend or sending external creator contracts.
- Destructive production schema or CloudKit/Drive backup format migrations.

## 5. Active v1 Build Checklist

### Sprint 0 — Cross-Platform Foundation & Entitlements
- [ ] Initialize Expo SDK 58 / RN 0.88 New Arch + Hermes V1 + Reanimated 4 workspace with SPM (iOS) and 16 KB page-size support (Android)
  - Status: workspace runs; `expo prebuild` passes for both platforms. Open: Expo's iOS template still uses a Podfile (only SuperwallKit comes through SPM), and 16 KB alignment is checked for the APK (`zipalign -P 16`) but not for an AAB.
- [ ] Request Apple `FamilyControls` Distribution entitlement across all 4 iOS targets
- [x] Build `core/tokens/`, `core/motion/` (`DeviceTierResolver` + `MotionSpecs`), `core/flags/`, and `core/copy/`

### Sprint 1 — Core Math, Encrypted Storage & Zero-PII Sync
- [x] Implement `LedgerCalculator.ts` and `TaperPlanner.ts` with 100% unit test coverage
- [ ] Implement encrypted SQLite (`SQLite3MultipleCiphers` + Keychain/Keystore) + iOS CloudKit + Android Drive `appDataFolder` + `.enc` export
  - Status: written and tested on Node SQLite, including `.enc` round-trip and tamper rejection. Uses SQLCipher through `expo-sqlite`, because no maintained React Native library ships SQLite3MultipleCiphers. On an Android 11 emulator the database reopens after a force-stop. CloudKit, Drive and `.enc` export on a device are untested.

### Sprint 2 — Hardcoded 28-Screen Onboarding & Isolated Commerce
- [x] Implement compile-time `OnboardingStep.S01..S28` TSX screens (forking, permission priming, Android Prominent Disclosure, S22 10s live swap, S24 hold-to-sign pact)
- [ ] Implement `services/commerce/StorePricingPort.ts` + Superwall (S25–S27 adaptive paywall + S28 50%-off exit) + Play Billing v9 (`PendingPurchasesParams`) + Mixpanel
  - Status: adapters and paywall screens written; dependency metadata resolves Play Billing 9.1.0. Needs Superwall and Mixpanel keys, store products and sandbox purchases.

### Sprint 3 — Native iOS & Android Shields, OEM Survival & Widgets
- [ ] Build `modules/ios-shield` (`FamilyControls`, `DeviceActivityMonitor` heartbeat, custom obsidian `ShieldConfiguration`, Lock Screen `WidgetKit`)
  - Status: written, never compiled (needs Xcode). Open items: `modules/ios-shield/README.md`.
- [ ] Build decoupled Kotlin `modules/android-shield` (Reels/Shorts-only `AccessibilityService` w/ +100/250/500ms retry, DM exclusion, 1-swipe friend-Reel grace, `specialUse` FGS, `WorkManager` heartbeat, `OemFixWizard`, `AppWidget`)
  - Status: written. Builds into a release APK with the real Android Gradle plugin (compileSdk 37). 108 Kotlin unit tests pass and lint reports no errors. On an emulator it blocks a stand-in Reels feed and leaves a chat alone. Not run on a real phone. Instagram, YouTube and TikTok view IDs and OEM settings screens are recalled, not verified. Open items: `modules/android-shield/README.md`.
- [ ] Verify 60fps locked performance on a 3–4 GB RAM Tier 0 Android test device and 120fps on a Tier 2 flagship

### Sprint 4 — QA, 15-Language Localization & Store Submission
- [ ] Verify StoreKit 2 & Play Billing v9 sandbox flows, Shield Heartbeat recovery, and 1-tap `Erase All Data`
- [ ] Record Apple `FamilyControls` demo video & Google Play 5-step `AccessibilityService` + `specialUse` demo videos
- [ ] Submit v1 to App Store Connect and Google Play Console (requires explicit user approval)

## 6. Way Ahead — Future Coding Session Hooks (v2 → v4, 2027–2029)

*Do not build in v1; keep interfaces cleanly decoupled so future sessions plug in directly:*
- **v2 (`features/os-surfaces/`):** iOS Live Activities / Dynamic Island (`ActivityKit`, `<4 KB` payload, `LiveActivityIntent` + `ControlWidget` Action Button), Android 16+ Live Updates (`Notification.ProgressStyle` for active timed sessions only, max 96dp chip), Siri/Android voice-first zero-screen urge logging.
- **v3 (`services/on-device-ai/` & `services/biometrics/`):** On-device private AI urge coach via Apple Foundation Models (8 GB RAM floor, 4,096-token window) + Android Gemini Nano / AICore & LiteRT-LM 0.21 (Gemma 4 E2B, 12 GB floor, deterministic fallback on Tier 0). Pre-emptive HRV stress-spike nudges via iOS HealthKit (`SDNN`) & Android Health Connect (`RMSSD` + `getChangesToken()`) with separate personal baselines.
- **v4 (`services/real-sweep/`):** Real-money auto-sweep turning `+$X.XX SAVED` into real weekly sweeps—**India:** UPI AutoPay Intent Flow (RBI 2026 24h PDN, NPCI non-peak rules) into SEBI-regulated Liquid MF / Gold ETF via BSE StAR MF v2.0 (strictly avoid unregulated Digital Gold per SEBI PR 70/2025); **US:** Plaid Transfer API + Reg E into partner-bank FBO savings pot (zero app custody to avoid 49-state MTL / SEC RIA triggers).

## 7. Session Log (Append-Only)

### 2026-12-25 — Session 1 (Cross-Platform, Motion, Hardcoded & Futuristic Upgrade)
- **Completed:** Completed unbiased 3-stack benchmark (RN/Expo vs. KMP+Native vs. Flutter vs. CMP), Android `AccessibilityService` + OEM survival audit, Tier 0/1/2 adaptive 60/120fps motion spec, hardcoded modular architecture, and v2–v4 futuristic roadmap. Upgraded `Tattva_PDR_v1.md` to v2.0 and rewrote `memory.md` to match.
- **Verified:** All 2026 store deadlines locked (CocoaPods read-only Dec 2, 2026; Play Billing v7 expired → target v9; Oct 29, 2026 Play Accessibility policy; RBI 2026 E-mandate & SEBI Nov 2025 Digital Gold warning).
- **Next Exact Task:** Sprint 0 — initialize Expo SDK 58 / RN 0.88 workspace and write `core/tokens/`, `core/motion/`, `core/copy/`, and `core/math/` (`LedgerCalculator` + unit tests).

### 2026-12-25 — Session 2 (Full App Build)
- **Completed:** Expo SDK 58 workspace in `tattva/`; all 28 onboarding screens; Ledger, Shield, Taper and Vault tabs; paywall gates; encrypted store and `.enc` backup; reminders; Superwall and Mixpanel adapters; `modules/ios-shield` and `modules/android-shield` source; native config plugins; deep links `tattva://swap` and `tattva://shield`.
- **Verified:** `tsc` clean; 41 Node tests pass; 100% coverage of `core/math`; Android, iOS and web bundles export; `expo prebuild` passes for both platforms in a scratch copy; browser walkthrough S01 to S28, purchase preview, all four tabs and Erase All Data with no console errors.
- **Not verified:** any Swift compile, a real Android Gradle build, any device or simulator run, real purchases, cloud backup, frame rate.
- **Not built:** 15-language localization (English only), gyroscope foil shader and Lottie milestones for Tier 1 and 2, use of the $0.99 streak-restore SKU.
- **Decisions:** Blocking starts when onboarding completes, not at S18, so someone who leaves at the paywall is not stuck with blocked apps. S21 shows product facts, not reviews, because there are no real ones yet. Rejected `expo-router`: onboarding order is a typed state machine and the app has four fixed tabs.
- **Owner inputs needed:** final bundle ID and package name (now `app.tattva.detox`, which also names the App Group and iCloud container), Apple team ID, Superwall and Mixpanel keys, Privacy and Terms URLs, app icon, Google OAuth client for Drive backup.
- **Next Exact Task:** Build both native apps on a machine with Xcode and the Android SDK, fix compile errors, then run the on-device lists in both module READMEs.

### 2026-12-25 — Session 3 (First Android Test APK)
- **Completed:** $0.99 streak restore (offered only when yesterday alone was missed and the streak was 3 days or more); app icon and splash; draft Privacy and Terms text, shown until real URLs are set; first release APK (`arm64-v8a` and `armeabi-v7a`, minSdk 29, targetSdk 36).
- **Fixed:** A database restored without its key locked the app for good; now it is replaced and `allowBackup` is off. The release build crashed at launch because R8 removed a WorkManager constructor; `modules/android-shield/app.plugin.js` now sets `android.r8.strictFullModeForKeepRules=false`.
- **Verified:** `tsc` clean; 46 Node tests and 108 Kotlin tests pass. On an Android 11 emulator (x86_64 build of the same code): onboarding to the paywall, preview purchase, a habit swap, force-stop and reopen, all four tabs, and Shield blocking against a stand-in app. No crashes.
- **Not verified:** any real phone; the ARM APK itself has been inspected but not run; the real Instagram, YouTube and TikTok apps; Android 12 and later; real purchases; cloud backup; frame rate; any Swift compile.
- **Test build limits:** Built with `EXPO_PUBLIC_TATTVA_PREVIEW_COMMERCE=1` (simulated purchases) and the template debug key. Never upload it to a store. A store build with another key needs an uninstall first.
- **Before a store build:** Drop the unused `SYSTEM_ALERT_WINDOW` and storage permissions that come from the Expo template.
- **Next Exact Task:** Owner installs the APK and reports whether Reels, Shorts and TikTok are blocked and DMs stay open; then correct `engine/SelectorTable.kt` from real layout dumps.

### 2026-12-25 — Session 4 (Honest Claims, Honest Savings, Free Craving Help, Cigarettes)
- **Why:** The owner asked for a harsh review as a smoker and approved four fixes from it, two of which change the PDR.
- **Completed:** (1) Copy that promised what the app does not do is corrected; `tests/CopyClaims.test.ts` ties the trial length to the store catalog. (2) Savings follow logged use: a uses-a-day question on S06, an "I used one" button on the Ledger and Taper tab, a check-in for unanswered days, one summary for every surface. (3) Craving help is first on the Ledger, free after a plan lapses, and linked from the paywall. (4) S03 asks for cigarettes, vapes or pouches, and the app uses those words.
- **Decisions:** Google Drive backup is hidden unless the build sets `EXPO_PUBLIC_TATTVA_DRIVE_BACKUP=1`, because every call fails without a Google OAuth client. A new day starts at local midnight even if the app stays open. Profiles and backups from the Session 3 APK still load; they are read as vapes at 10 uses a day.
- **Reviewed but not changed (owner has not decided):** swaps can be repeated without doing them; no nicotine-free counter; no way to edit the profile or restart a taper; no quitline or treatment information; the analytics text does not mention that the S03 fork choice is sent.
- **Verified:** `tsc` clean; 56 Node tests pass; 100% coverage of `core/math`. Browser walkthroughs with no console errors: a smoker through S01 to S28, five days of logged use with every figure checked by hand, a lapsed plan, Erase All Data, and the pouches-only and reels-only paths. The new ARM APK builds with the same test key as the first, so it installs over it. On the Android 11 emulator, the new build installed over the first one kept its encrypted data, and a logged use lowered the day's savings and survived a restart. A new smoker also went from S01 through the paywall's free craving help and a preview purchase to the Ledger there, with no crashes. No native code changed.
- **Not verified:** same list as Session 3: real phones, real Instagram, YouTube and TikTok, Android 12 and later, real purchases, cloud backup, any Swift compile.
- **Next Exact Task:** Owner tests the new APK on a phone and approves the English copy; then translate it.

### 2026-12-25 — Session 5 (Installable Test Build, Swaps Must Be Done, Quitlines)
- **Why:** The owner's phone blocked the test APK (Play Protect), and they approved two more fixes from the smoker review, built with parallel subagents.
- **Completed:** (1) `EXPO_PUBLIC_TATTVA_NO_BLOCKER=1` builds a test APK without the accessibility service; `SYSTEM_ALERT_WINDOW` and the storage permissions are removed from every build. (2) A swap starts a timer and is logged only after the habit's full time and a confirmation, from the Ledger, Taper tab and widgets. (3) Quitlines for nicotine users. (4) Fixed: the urge help credited a second session instantly.
- **Still open:** a finished swap never expires; moving the phone clock skips the wait; the urge help can be repeated; nothing notifies when a swap's time is up; the earlier review items about a nicotine-free counter, profile editing, treatment information and analytics wording.
- **Before release:** recheck quitline numbers (Canada changes providers in March 2027; Yukon uses 1-866-221-8393 from 2027-01-02). Android developer verification is announced to reach all countries during 2027, which affects sideloaded test builds.
- **Verified:** `tsc` clean; 63 Node tests pass with 100% math coverage; browser walkthrough of the merged code with no console errors; 108 Kotlin unit tests pass under Gradle; both test APKs build. On an Android 11 emulator, the no-blocker build: installing over the previous build's data keeps it; a new smoker gets from S01 to the Ledger; a quitline number opens the dialer prefilled; a swap logs nothing until confirmed after its 2 minutes and survives killing the app; a second urge help starts near 60 seconds again; the Shield tab says it is not available; no crashes.
- **Not verified:** any real phone (including whether this APK now passes Play Protect), Swift compile, both widgets' new behaviour, real dialer, real Instagram, YouTube and TikTok, real purchases, cloud backup.
- **Next Exact Task:** Owner installs `tattva-3-phone.apk`. To test blocking: try the full build with `adb install` from a computer, or use Play internal testing (needs a release key and the owner's approval).

