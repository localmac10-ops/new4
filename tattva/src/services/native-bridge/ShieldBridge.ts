import { requireOptionalNativeModule } from "expo";

import type { AndroidOemVendor } from "../../core/copy/ShieldCopy.ts";

/**
 * Typed contract for the native Shield module (`TattvaShield`).
 * iOS: modules/ios-shield (FamilyControls + ManagedSettings).
 * Android: modules/android-shield (AccessibilityService in its own process).
 *
 * Both platforms export every function; a call that has no meaning on the
 * platform rejects with code `E_UNSUPPORTED`.
 */
export type ShieldAuthorizationStatus = "not_determined" | "denied" | "approved";

export interface ShieldStatus {
  /** iOS: AuthorizationCenter status. Android: AccessibilityService enabled in system settings. */
  readonly authorization: ShieldAuthorizationStatus;
  /** Blocking rules are applied and enabled. */
  readonly blockingActive: boolean;
  /** Last time the native side proved it was alive (Android service heartbeat, iOS monitor extension). */
  readonly lastHeartbeatMs: number | null;
  /** Android Prominent Disclosure consent. Always true on iOS. */
  readonly prominentDisclosureAccepted: boolean;
}

export interface AndroidFeedRules {
  readonly instagramReels: boolean;
  readonly youtubeShorts: boolean;
  readonly tiktok: boolean;
  /** A friend-sent Reel opened from DMs plays once; the first swipe to the next one blocks. */
  readonly friendSentReelGrace: boolean;
}

export interface IosSelectionSummary {
  readonly applicationCount: number;
  readonly categoryCount: number;
  readonly webDomainCount: number;
}

/** Copy shown on the native block screen. Built in TS from ShieldCopy so wording stays in one registry. */
export interface ShieldOverlayContext {
  readonly title: string;
  readonly body: string;
  readonly primaryButton: string;
}

export interface ShieldNativeModule {
  getStatus(): Promise<ShieldStatus>;
  /**
   * iOS: FamilyControls `.individual` authorization prompt.
   * Android: opens Accessibility settings. Rejects `E_DISCLOSURE_REQUIRED`
   * unless the Prominent Disclosure was accepted first.
   */
  requestAuthorization(): Promise<ShieldAuthorizationStatus>;
  /** Android only. Records the user's answer to the Prominent Disclosure dialog. */
  setProminentDisclosureAccepted(accepted: boolean): Promise<void>;
  /** iOS only. Presents FamilyActivityPicker and stores the selection in the App Group. */
  presentActivityPicker(): Promise<IosSelectionSummary>;
  /** Android only. */
  setAndroidFeedRules(rules: AndroidFeedRules): Promise<void>;
  setBlockingEnabled(enabled: boolean): Promise<void>;
  setOverlayContext(context: ShieldOverlayContext): Promise<void>;
  /** Android: derived from Build.MANUFACTURER. iOS: "generic". */
  getOemVendor(): Promise<AndroidOemVendor>;
  /** Android only. Opens the OEM settings screen for the given 0-based wizard step. Resolves false if no deep link exists. */
  openOemSettings(stepIndex: number): Promise<boolean>;
  /** Re-applies blocking after the OS or OEM disabled it. */
  repair(): Promise<ShieldStatus>;
}

const native = requireOptionalNativeModule<ShieldNativeModule>("TattvaShield");

/**
 * False only in the sideload test build (EXPO_PUBLIC_TATTVA_NO_BLOCKER=1). It ships without the
 * accessibility service, because Play Protect refuses to sideload an app that declares one.
 */
export const BLOCKER_IN_BUILD = process.env.EXPO_PUBLIC_TATTVA_NO_BLOCKER !== "1";

/** Null where the native module is not linked (web preview, unit tests) or the build has no blocker. */
export const ShieldBridge: ShieldNativeModule | null = BLOCKER_IN_BUILD ? native : null;

export const SHIELD_UNAVAILABLE_STATUS: ShieldStatus = {
  authorization: "not_determined",
  blockingActive: false,
  lastHeartbeatMs: null,
  prominentDisclosureAccepted: false,
};

export async function getShieldStatus(): Promise<ShieldStatus> {
  if (ShieldBridge === null) return SHIELD_UNAVAILABLE_STATUS;
  return ShieldBridge.getStatus();
}
