# Taत्त्व (Tattva) — Product Requirements & Architecture Document (PDR v2.0 — Cross-Platform iOS & Android)

**Product Wordmark:** `Taत्त्व`
**App Store / Google Play Searchable Name:** `Tattva: Dopamine Detox & Quit`
**Platforms & Reach:** iOS `17.0+` & Android `10+ (API 29+)` — engineered for **all phone tiers** (from 2–4 GB RAM budget MediaTek/Mali Androids to 120Hz ProMotion/LTPO flagships)
**Architecture Philosophy:** **100% Hardcoded & Well-Distinguished** (compile-time typed screens, copy registries, motion curves, tokens, and state machines—zero untyped runtime JSON magic)
**Privacy Model:** Zero-PII, Local-First Encrypted SQLite (`SQLite3MultipleCiphers`) + Private CloudKit (iOS) / Google Drive `appDataFolder` (Android)
**Monetization:** Hard Paywall (3-Screen Trial Anxiety Killer + Exit-Intent Recovery + Lifetime Tier) via Superwall, StoreKit 2 (iOS), and Google Play Billing Library v9 (Android)

## 1. Unbiased Cross-Platform Stack Verdict (Late 2026)

To achieve maximum reach across both iOS and budget-to-flagship Androids with 60–120fps animations and deep OS-level app/feed blocking, we evaluated all three viable late-2026 stacks symmetrically.

| Attribute | **React Native (Expo SDK 58 / RN 0.88 New Arch + Hermes V1)** | **KMP Shared Logic + Native SwiftUI / Jetpack Compose** | **Flutter (3.47+ / Impeller + Pigeon)** | **KMP + Compose Multiplatform (CMP 1.10)** |
| :--- | :--- | :--- | :--- | :--- |
| **60/120fps on Budget 2–4 GB Android** | Strong on standard UI via Reanimated 4 UI-thread worklets. **Trap:** `react-native-skia` defaults to `TextureView` (85% jank @ 120Hz on low-end Android) unless forced to `<Canvas opaque={true}>` (`SurfaceView`) or avoided. | **Gold standard.** Native HWUI/Compose on Android (with Strong Skipping + Baseline Profiles) and native SwiftUI/UIKit on iOS. | **Split.** AOT shaders remove Skia jank on Vulkan, **but** Impeller falls back to OpenGLES on legacy MediaTek/Mali (`ro.vendor.build.version.sdk < 32`), measuring ~1.9x median raster time vs. Skia. | Native Android speed, **but** iOS runs Skia renderer with high resident memory. |
| **Cold Start & Binary Size** | Android: 410–838ms TTID, **15.8 MB download / 33.8 MB installed** (matched app). iOS: 822–1041ms TTID, 9.9 MB download. | **Smallest & fastest.** Android: 158–245ms TTID, **2.0 MB download / 3.9 MB installed** (~8x smaller than RN). iOS: native launch speed. | ~12.1 MB minimal `arm64-v8a` engine libs; typical production APK 18–42 MB. | Android: 2.0 MB download. iOS: **~800ms Skia init floor**, +9 MB over SwiftUI. |
| **Steady-State RAM** | Android: **175.6–232.2 MB PSS** (resident JS heap). iOS: **44.7–131.4 MB** (lowest on iOS). | **Lowest on both:** Android **59.7–121.0 MB PSS**; iOS native minimal footprint. | Moderate (Dart AOT + Impeller textures). | Android: 59.7–121 MB. iOS: **157–251 MB** (3–4x RN; jetsam risk alongside extensions). |
| **OS Blocking Bridges (`FamilyControls` + `AccessibilityService`)** | Best iOS Screen Time plugin (`react-native-device-activity` Expo config plugin). Android `AccessibilityService` runs as a **decoupled native Kotlin process** (never boots JS/Hermes). | **Zero bridge tax.** Direct Kotlin for Android `AccessibilityService`/Widgets and direct Swift for iOS `FamilyControls`/`WidgetKit`. | High friction: Pigeon bridges + manual Xcode targets (`DeviceActivityReport`, `ShieldConfig`, `WidgetKit`). | Direct on Android; still requires SwiftUI + `cinterop` wrappers for iOS extensions. |
| **Superwall + RevenueCat + Mixpanel Parity (Late 2026)** | **GA on all 3** (Superwall Expo 1.9.2+, RevenueCat, Mixpanel w/ Session Replay & Feature Flags). | **GA on all 3** (native iOS & Android reference SDKs, day-one store features). | **GA on all 3** (Superwall Flutter 2.9.0+, `purchases_flutter` ^12, Mixpanel Flutter). | **High risk:** Superwall KMP is **Beta** (`minSdk 26`); **no official Mixpanel KMP SDK**. |

### Final Stack Decision & Reversal Trigger
- **Primary v1 Stack: React Native (Expo SDK 58 / RN 0.88 New Architecture + Hermes V1 + Reanimated 4)** paired with **decoupled native Kotlin (Android `AccessibilityService`, `DeviceAdmin`/OEM wizard, `AppWidget`) and native Swift (iOS `FamilyControls`, `DeviceActivityMonitor`, `ShieldConfiguration`, `WidgetKit`) modules**.
  - *Why:* Fastest solo/AI shipping speed (Claude Fable 5.2), GA parity on Superwall + RevenueCat + Mixpanel, lowest iOS RAM footprint alongside Screen Time extensions, and zero JS-runtime overhead during background Android blocking because the Kotlin `AccessibilityService` runs in its own tiny native process.
  - *Mandatory 2026 Store Constraint:* CocoaPods trunk became read-only on December 2, 2026—all iOS native dependencies must resolve via **Swift Package Manager (SPM)**, and Android native binaries must support **16 KB page sizes**.
- **Explicit Reversal Trigger (When to Flip):** Flip to **KMP Shared Logic + Native SwiftUI / Jetpack Compose** *if and only if* >60% of initial user acquisition targets **2–3 GB RAM budget Android devices in India** where a 2.0 MB download / <100 MB PSS footprint directly determines install conversion and prevents Android Low Memory Killer (LMK) terminations. **Avoid CMP** for v1 due to Beta Superwall KMP, missing official Mixpanel SDK, and 3–4x iOS RAM usage.

## 2. Product Identity, Naming & ASO Architecture

- **In-App Wordmark, Icon & Viral Watermark:** **`Taत्त्व`** (bold geometric Latin `Ta` + heavy Devanagari `त्त्व`).
- **App Store / Google Play Title (30 chars max):** `Tattva: Dopamine Detox & Quit` (29 chars) — guarantees English keyboards typing `tattva` rank #1 immediately.
- **Subtitle / Short Description:** `Reels Blocker & Cash Saved` (26 chars).
- **Primary Keyword Strategy:** Capture `"dopamine detox"` (US popularity 20, difficulty 17 — wide open) + `"quit vaping"`, `"zyn"`, `"reels blocker"`, `"shorts blocker"`, `"screen time"`, `"tattva"`.
- **Mandatory Store Disclosure (Top of Description):**
  > `*FULL LEDGER, STRICT BLOCKING, AND TAPER PLANS REQUIRE A SUBSCRIPTION OR LIFETIME UNLOCK. NOT MEDICAL ADVICE.`
- **15-Language Localization Day 1:** EN, ES, HI, PT-BR, DE, FR, JA, KO, AR, IT, NL, RU, ZH-Hans, ID, TR.

## 3. Core Signature Mechanic: Burned Cash vs. Reclaimed Ledger

Every completed replacement good habit or resisted urge credits real calculated savings **directly against the user's prior burned cash and time**:
- **Annual Cash Burn:** `annualCashBurn = weeklySpend * 52` (for `reels_only` users with `$0` vice spend, computes **Annual Focus Value Burned** = `dailyScrollHours * 365 * hourlyRate`).
- **Lifetime Years Lost:** `lifetimeYearsLost = (dailyScrollHours * 365 * max(10, 80 - userAge)) / 8760.0`.
- **Per-Swap Reclaim Formula:** one swap is worth one use, `(annualCashBurn / 365.0) / usualUsesPerDay`. For `reels_only` users it is `(minutes / 60) * hourlyRate`. A day never saves more than `annualCashBurn / 365.0`.
- **Savings follow logged use (nicotine users):** `unspent(used) = (annualCashBurn / 365.0) * (1 - used / usualUsesPerDay)`.
  - A full past day with logged use saves `unspent(used)`. It is negative once use passes the usual amount, and then it lowers the total. The total never goes below zero.
  - Today, the part-day of onboarding, and days nobody answered for count only their swaps, and never more than `unspent(used)`.
  - A day without a log is asked about on the Ledger. It is never counted as zero use.
- **A swap has to be done:** tapping Swap (Ledger, Taper tab or widget) starts the habit and logs nothing. One runs at a time, timed from a stored start. After the habit's full minutes the user confirms it, and it is logged at that moment; Cancel logs nothing. The 60-second urge help and the S22 guided swap work as before.
- **One figure everywhere:** Ledger, Taper tab, widget and share receipt read the same summary.
- **Mandatory Receipt Copy Format (Hardcoded in `core/copy/LedgerCopy.ts`):**
  - Hero Delta: **`+$0.55 SAVED`** · **`+30 MIN RECLAIMED`**
  - Direct Contrast Line: **`Saved against the $2,410/yr you were burning on vaping`**
- **Craving help is free:** the 60-second breathing help is the first button on the Ledger, works after a plan lapses, and is linked from S25 to S28. It logs an `urge_beat` like any other.
- **Quitlines (nicotine users only):** a link under the urge button and inside the urge help lists public-health quitlines for the US, England, India, Canada and Australia, the device's region first, and opens the dialer. Free with or without a plan. England and Australia charge for the call, so the list never calls them all free. Numbers were checked against official pages on 2026-12-25; recheck before release and after March 2027 (Canada is changing providers).
- **Sideload test build:** Google Play Protect blocks installing an app with an accessibility service from a browser, chat app or file manager. `EXPO_PUBLIC_TATTVA_NO_BLOCKER=1` builds a test APK without the Reels blocker that installs that way. Store builds always include the blocker.
- **Nicotine Taper Schedule:** Weekly step-down ceiling `weekAllowance(w) = max(0, round(baselineDailyUnits * (1 - w / targetQuitWeeks)))` across 4, 8, or 12 weeks.

## 4. "All Hardcoded & Well-Distinguished" Modular Architecture

Zero untyped runtime JSON configs, zero magic string keys, zero reflection. Every token, motion curve, copy string, onboarding screen, and paywall state is **compile-time typed and isolated into strict modules**:

```text
tattva/
├── src/
│   ├── core/
│   │   ├── tokens/          # Hardcoded Colors, Typography, Spacing(4pt), Radii, TieredSurfaces
│   │   ├── motion/          # Hardcoded MotionSpec springs + DeviceTierResolver (Tier 0/1/2)
│   │   ├── copy/            # Exhaustive typed registries (OnboardingCopy, LedgerCopy, PaywallCopy, ShieldCopy)
│   │   ├── flags/           # Compile-time FeatureFlags (On | Off | TierGated(minTier))
│   │   └── math/            # Pure deterministic LedgerCalculator & TaperPlanner (100% unit-tested)
│   ├── features/
│   │   ├── onboarding/      # Exhaustive OnboardingStep enum (S01..S28) -> 1:1 hardcoded TSX screens
│   │   ├── ledger/          # BurnedVsSavedLedgerCard, ReclaimReceiptModal, UrgePanicView
│   │   ├── shield/          # Unified ShieldTab + Android OEM Fix Wizard + Shield Health Banner
│   │   ├── taper/           # TaperTab, DailyAllowanceRing, CravingSwapSheet
│   │   └── vault/           # VaultTab, 9:16 ShareReceiptExporter, EncryptedBackup, EraseAllData
│   ├── services/
│   │   ├── storage/         # Encrypted SQLite (SQLite3MultipleCiphers) + Keychain/Keystore + CloudKit/Drive AppData
│   │   ├── commerce/        # Strictly isolated StorePricingPort (Superwall + StoreKit 2 + Play Billing v9)
│   │   ├── analytics/       # Typed Mixpanel event dispatcher (zero Accessibility data ever logged)
│   │   └── native-bridge/   # Typed TurboModule / Expo Module interfaces for iOS & Android Shield/Widgets
├── modules/
│   ├── ios-shield/          # Swift: FamilyControls, DeviceActivityMonitor, ShieldConfiguration, WidgetKit
│   └── android-shield/      # Kotlin: Decoupled AccessibilityService (Reels/Shorts), specialUse FGS, AppWidget
└── docs/
    ├── Tattva_PDR_v1.md
    └── memory.md
```

## 5. Adaptive 60/120fps Motion & All-Tier Device Performance Engine

### 5.1 Runtime Device-Capability Classifier (`DeviceTierResolver`)
Evaluated once at cold start; **dynamically steps down** on thermal/battery/resource pressure with a 30–60s hysteresis cooldown (never upgrades mid-session after a thermal drop):

| Tier | Target Hardware | Android Detection | iOS Detection | Motion & Visual Adaptation |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0 (Low-End)** | 2–4 GB RAM, legacy Mali/Adreno, low-power/thermal | `ActivityManager.isLowRamDevice()` OR `mediaPerformanceClass <= 30` | `maximumFramesPerSecond <= 60` on older HW, OR `thermalState` ∈ `{.serious, .critical}`, OR `lowPowerModeEnabled`, OR iOS 27 `systemPrefersReducedResourceUsage` | **Locked 60fps floor:** Opacity + `translationY` GPU-composite-only transitions; **zero** `BackdropFilter`/blur (solid translucent tint `#141418F2`); static vector Ledger Card; zero particles. |
| **Tier 1 (Mid-Range)** | 6–8 GB RAM, 60–90Hz Vulkan/Metal | `mediaPerformanceClass` in `31..33` AND `!isLowRamDevice()` | `maximumFramesPerSecond == 60`, `thermalState` ∈ `{.nominal, .fair}` | Shared-element hero transitions + standard Reanimated 4 springs; single-pass cached blur on modals only; milestone Lottie/sprite animation. |
| **Tier 2 (Flagship)** | 8–12+ GB RAM, 120Hz ProMotion/LTPO | `mediaPerformanceClass >= 34` | `maximumFramesPerSecond == 120`, `thermalState == .nominal`, `!lowPowerModeEnabled` | Full 120Hz velocity-transfer springs + live gyroscope specular foil shader on `Taत्त्व` Ledger Card + pooled haptic particles. |

### 5.2 Hardcoded Spring Physics & Accessibility Compliance
- **`tattvaSnappy`** (`dampingRatio: 1.0`, `stiffness: 1500` — critically damped, zero overshoot): Tab switches, Ledger counters, urge-log taps.
- **`tattvaGentle`** (`dampingRatio: 0.85`, `stiffness: 300`): Hero Ledger card expansion, 60-second breathing pacer.
- **`tattvaCelebration`** (`dampingRatio: 0.60`, `stiffness: 300` — Tier 1/2 only): `+$X.XX SAVED` receipt stamp, `COMMITTED` pact stamp.
- **Reduced Motion & Transparency:** Check `UIAccessibility.isReduceMotionEnabled` / `isReduceTransparencyEnabled` (iOS) and `Settings.Global.ANIMATOR_DURATION_SCALE == 0f` (Android). When active, replace all slides/scales/parallax/gyro shaders with `150ms` opacity crossfades and opaque cards.

## 6. Hardcoded 28-Screen Onboarding, Paywall & Exit Flow

All 28 screens are compile-time typed components under `src/features/onboarding/steps/S01..S28.tsx`:

| ID | Stage | Exact Verbatim Core Copy & Mechanics | Platform / Branching |
| :--- | :--- | :--- | :--- |
| **S01** | Hero Hook | **"Stop burning your money & focus."** Animated `Taत्त्व` card flipping `-$2,410/yr` → `+$6.60 every day you stay free`. CTA: `Start Reset` | Both OS |
| **S02** | Endowment Artifact | **"Meet your Taत्त्व Ledger."** Holographic/vector card stamped `Day 0 · $0.00 Reclaimed · Today`. Reappears on Paywall. | Both OS |
| **S03** | Core Fork | **"What's draining you most right now?"** (`Reels & Shorts`, `Smoking, Vaping or Pouches`, `Both — Full Dopamine Reset`). Nicotine users then pick `Cigarettes`, `Vapes` or `Nicotine Pouches` on the same screen | Sets `forkType` and `nicotineProduct` (the product never goes to analytics) |
| **S04** | Attribution | **"Where did you hear about Taत्त्व?"** (`TikTok` #1, `Instagram`, `YouTube`, `Friend`, `Reddit`, `Store Search`) | Both OS |
| **S05** | Scroll Input | **"How many hours a day do you lose to Reels, Shorts, or feeds?"** Tactile slider (`0.5h`–`10h+`) | `reels` & `both` |
| **S06** | Vice Spend | **"How much do you use, and what does it cost you?"** Uses-a-day stepper in the product's own words + locale-formatted weekly spend stepper | `nicotine` & `both` |
| **S07** | Trigger Windows | **"When do cravings or doomscrolling hit hardest?"** (`Waking up`, `Work breaks`, `Stress`, `Before bed`, `With coffee`) | Times the reminders. Does not switch the Shield on |
| **S08** | Objection Kill | **"Have you tried cutting back with willpower alone?"** → Contrast chart: `Taत्त्व System` (emerald) vs. `Willpower Alone` (red) | Both OS |
| **S09** | Demographics | **"How old are you?"** + optional first name (binds to Ledger & Pledge; never leaves device) | Computes `lifetimeYearsLost` |
| **S10** | Symptom Mirror | **"Which of these feel familiar?"** (`Brain fog`, `Short focus`, `Wasted cash guilt`, `Poor sleep`, `Anxious without it`) | Intent lock |
| **S11** | Feed-Only Edge | **"You don't need to delete Instagram—just kill the infinite feed."** Visual: Reels blocked, DMs open | `reels` & `both` |
| **S12** | Loader | **"Calculating your annual burn rate…"** (2.5s GPU-smooth progress bar) | Both OS |
| **S13** | Burn Reveal | **"You're on track to burn `$2,410` and `18.2 years` of your life."** Remaining-life dot grid + non-medical footnote | Dynamic math |
| **S14** | Swap Equation | **"Every good habit now pays back your burned debt."** Visual: `1 Cigarette Skipped → +$0.55 Saved Against Burned Cash` | Both OS |
| **S15** | Pick 3 Habits | **"Choose 3 replacement habits to earn back your cash & time."** (`2-Min Breathing`, `15-Min Walk`, `25-Min Deep Work`, `20 Pushups`, `Cold Water`, `Read 5 Pages`) | Saves `HabitReplacement` |
| **S16** | Reset Date | **"Your Taत्त्व Reset Date: `[Computed Date]`"** + projected Day 30 & Year 1 savings | Both OS |
| **S17** | Shield Permission Prime | **iOS:** Literal Screen Time `Continue` mockup. **Android:** Mandatory standalone **Prominent Disclosure dialog** explaining exact on-device `AccessibilityService` usage with affirmative `Agree` + non-trapping `Skip for now` option. | Platform-specific compliance |
| **S18** | App / Feed Lock | **iOS:** Native `FamilyActivityPicker` (3–5 trigger apps + Safari short-form web rules). **Android:** Toggle `Instagram Reels`, `YouTube Shorts`, `TikTok` + optional **Friend-Sent Reel Grace (1-swipe rule)** + OEM AutoStart quick-check. | Platform-specific |
| **S19** | Notification Prime | **"Get alerted before cravings—and before any trial ends."** Pointing-hand iOS/Android dialog mockup → real system prompt | Both OS |
| **S20** | Widget Preview | **"Start a habit swap in 1 tap from your Lock Screen."** On Android: **"…from your Home Screen."** (Android has a Home Screen widget only). Live preview of `Taत्त्व` widget | Both OS |
| **S21** | Honest Proof | Verified user review cards (dynamically synced to real store ratings; zero fabricated user counts) | Both OS |
| **S22** | Real "Aha" Preview | **"Try your first Habit Swap right now."** 10-second breathing ring → fires real haptic receipt: **`+$0.55 SAVED against the $2,410/yr you were burning`** | Proves value pre-paywall |
| **S23** | Zero-PII Trust | **"Your habits never touch our servers."** On-device encrypted SQLite. Backups are optional and encrypted with the user's passphrase | Exploits QUITTR/Reframe fear |
| **S24** | Physical Pledge | Receipt contract: **`I PLEDGE TO RECLAIM $2,410 & 730 HOURS THIS YEAR.`** Draw signature + 1.8s haptic ramp → **`COMMITTED`** stamp | Zero account creation |
| **S25** | Paywall Step 1 | **"Start your reset free for 3 days."** (must match the store trial length; a test checks it) Shows user's Ledger Card + `✓ No Payment Due Now` + **`Try for $0.00`** | Superwall `onboarding_complete` |
| **S26** | Paywall Step 2 | **"We'll send a reminder before your trial ends."** Subhead says to cancel in the store's subscription settings, not "in one tap". Bell graphic tied to S19 notifications. CTA: **`Continue for $0.00`** | Both OS |
| **S27** | Paywall Step 3 | **Annual (`$29.99/yr`, 3-day trial, pre-selected)** vs. **Monthly (`$9.99/mo`, no trial — tapping mutates headline to `"Unlock Taत्त्व to reclaim faster"`)** + **Lifetime (`$59.99`)**. Clear auto-renewal terms, `Restore`, `Privacy`, `Terms`. *(Android Play compliance: display full `$29.99/year` prominently, not divided monthly cost as primary price.)* | Isolated in `services/commerce` |
| **S28** | Exit Recovery | Triggered on S27 close/cancel: **"Don't go back to burning `$200/month`."** One-time **50% OFF First Year (`$14.99/yr`)** + Lifetime | Superwall `paywall_abandon` |

## 7. Cross-Platform Blocking, Android Policy & OEM Survival Engine

### 7.1 iOS Shield (`modules/ios-shield` — Swift)
- `FamilyControls` Distribution entitlement requested across all 4 targets (`TattvaApp`, `ActivityMonitor`, `ShieldAction`, `ShieldConfiguration`).
- Blocks selected 3–5 trigger apps + Safari mobile short-form domains (`youtube.com/shorts`, `instagram.com/reels`, `tiktok.com`) via `ManagedSettings.webContent`.
- Custom dark obsidian `ShieldConfiguration` screen: `"You're reclaiming $2,410/yr — Tap to Swap Habit"`.

### 7.2 Android Reels/Shorts-Only Blocker (`modules/android-shield` — Decoupled Native Kotlin)
- **Play Policy Compliance (Oct 29, 2026 rules):**
  - Strictly set `android:isAccessibilityTool="false"`.
  - Standalone in-app Prominent Disclosure dialog before Settings redirect; affirmative consent + working decline path; zero Accessibility data sent to Mixpanel, ads, or any server.
  - Submit 5-step Play Console declaration video (launch → prominent disclosure → grant → decline/re-trigger → live Reels block). **Critical track trap:** Ensure no stale Internal/Closed test AAB carries legacy declarations.
- **Reels/Shorts Detection Without Blocking DMs:**
  - Scope `packageNames` strictly to `com.instagram.android`, `com.google.android.youtube`, `com.zhiliaoapp.musically` (never inspect banking, messaging, or keyboard apps).
  - Event-driven (`TYPE_WINDOW_STATE_CHANGED`, `TYPE_WINDOW_CONTENT_CHANGED`, `TYPE_VIEW_SCROLLED`) with **bounded incremental retry checks (+100ms, +250ms, +500ms)** to handle async UI hydration.
  - **Multi-signal rule:** Require positive vertical-pager + right-rail action stack signatures AND **negative exclusion rules** (ignore if DM compose box or horizontal landscape video player is present). Trigger on **1st swipe (`TYPE_VIEW_SCROLLED`)** so friend-sent Reels in DMs play once without blocking intentional sharing.
  - **Versioned Hardcoded Selector Table + Structural Fallback:** Keyed by `packageName` + `versionCode` range; falls back to structural tree heuristics if Instagram/YouTube renames resource IDs.
- **Surviving OEM Battery Killers (Xiaomi HyperOS, Samsung OneUI, Oppo/Realme ColorOS, Vivo FuntouchOS, OnePlus OxygenOS):**
  - Declare `android:foregroundServiceType="specialUse"` with `PROPERTY_SPECIAL_USE_FGS_SUBTYPE` and Play Console justification video (never `shortService` or `dataSync` from `BOOT_COMPLETED` on Android 15+).
  - **In-App OEM Fix Wizard:** Detects `Build.MANUFACTURER` and surfaces exact 2-step deep links (Xiaomi Autostart + Recents padlock; Samsung `Never sleeping apps`; Oppo/Realme `Background freeze` off; Vivo background power allow; OnePlus Recents padlock to prevent overnight reversion).
  - **Cross-Platform Shield Health Heartbeat:** Android `WorkManager` (every 30 min) verifies `AccessibilityManager.getEnabledAccessibilityServiceList()` + `lastHeartbeatTs`; iOS checks `AuthorizationCenter.shared.authorizationStatus` on resume. Surfaces a 1-tap **"Repair Shield"** banner if OS/OEM ever disables blocking.

## 8. Zero-PII Local Storage, Billing & Compliance Matrix

- **Local Database:** Encrypted SQLite via **SQLite3MultipleCiphers** (`PRAGMA key` stored exclusively in iOS Keychain / Android Keystore; startup assertion verifies `PRAGMA cipher` is non-empty).
- **Zero-Server Sync:** iOS private CloudKit; Android **Google Drive `appDataFolder`** (`drive.appdata` is a **Non-sensitive** OAuth scope—zero annual restricted-scope audit; encrypt DB snapshot client-side before upload); plus **encrypted `.enc` file export/import** for zero-account users and iOS↔Android migration.
- **Billing Rules (Late 2026):**
  - **iOS:** StoreKit 2 + Superwall (SPM only). Post-$10K MRR: enable Superwall App-to-Web / Stripe US checkout to recover 15–25% store margin.
  - **Android:** Target **Google Play Billing Library v9** (v7 is expired; v8 requires explicit `PendingPurchasesParams`). Note Google Play's 10% subscription service fee is live in US/UK/EEA (Jun 30, 2026) and rolls out to **India/RoW on Sept 30, 2027**. Link directly to Google Play Subscription Center in Vault settings.
  - **Data Deletion:** Working 1-tap `Erase All Local & Cloud Data` button in Vault; because no developer-side account exists, document offline/client-side storage cleanly in Google Play Data Safety.

## 9. "Way Ahead" — Futuristic Vision Roadmap (v2 → v4, 2027–2029)

Architected cleanly as isolated future modules so v1 stays lean while every interface is already future-proofed:

### v2 (Q2–Q3 2027) — Ambient OS Surfaces & Zero-Screen Voice Logging
- **iOS Live Activities & Dynamic Island (`ActivityKit`):** Live 15-min craving-surf or focus-detox countdown (`<4 KB` payload cap, up to 8h Dynamic Island + 4h Lock Screen) with interactive `LiveActivityIntent` buttons (`+Log Urge Beat`) and `ControlWidget` bound to the iPhone Action Button.
- **Android 16+ Live Updates (`API 36+`):** `Notification.ProgressStyle` with `POST_PROMOTED_NOTIFICATIONS` strictly for active timed detox/craving sessions (max 96dp status chip, `<7` chars critical text; never used for ambient daily counters per Play policy).
- **Voice-First Zero-Screen Capture:** iOS App Shortcuts (`"Hey Siri, log a Taत्त्व urge"`) and Android App Actions so users defeat cravings without unlocking their phone into doomscroll surfaces.

### v3 (Late 2027–2028) — On-Device Private AI Coach & Biometric Craving Prediction
- **100% Private On-Device AI Coach ($0 Cloud LLM Cost):**
  - **iOS:** Apple Foundation Models (`SystemLanguageModel`, 8 GB RAM floor / iPhone 15 Pro+, 4,096-token session window with automatic transcript compaction, `@Generable` structured habit interventions).
  - **Android:** Gemini Nano via **AICore / ML Kit GenAI** (`nano-v4-fast` Gemma 4 E2B / `nano-v4-full` E4B, 12 GB RAM flagship floor) + **LiteRT-LM 0.21+** fallback (52 tok/s GPU on flagship) + deterministic offline rule engine on Tier 0 devices.
- **Biometric Pre-Emptive Craving Nudges:**
  - **iOS HealthKit** (`heartRateVariabilitySDNN` + background delivery entitlement) & **Android Health Connect** (`HeartRateVariabilityRmssdRecord` via periodic `WorkManager` + `getChangesToken()`).
  - Maintains **separate personal rolling baselines** (SDNN ≠ RMSSD); filters out workouts and fires a subtle haptic habit-swap nudge when resting HRV drops sharply before a user consciously reaches for a vape or Reels.

### v4 (2028–2029) — Real-Money "Saved Against Burned Cash" Auto-Sweep
Turn virtual **`+$8.50 SAVED`** into **real money automatically swept into a wealth pot**—strictly via regulated zero-custody partner rails:
- **India (INR):** **UPI AutoPay Intent Flow** (via RBI-licensed PA e.g., Decentro; compliant with **RBI E-mandate Framework 2026** mandatory 24-hour Pre-Debit Notification, ₹15K general / ₹1L MF cap, and **NPCI non-peak presentation rules**). Batch daily virtual savings into a weekly non-peak sweep into **SEBI-regulated Liquid Mutual Funds or Gold ETFs** via BSE StAR MF v2.0. **Hard Regulatory Guardrail:** Never integrate unregulated "Digital Gold" (SEBI PR No. 70/2025 explicitly warned Digital Gold lacks investor protection) and never custody user funds.
- **US (USD):** **Plaid Transfer API** (`/transfer/recurring/create`) with explicit **Regulation E** disclosures sweeping batched weekly savings into a **partner-bank FBO savings pot** (or zero-custody 1-tap transfer intent)—avoiding 49-state Money Transmitter Licensing and SEC Investment Adviser triggers.
