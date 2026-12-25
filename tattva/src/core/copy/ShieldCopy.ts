export type AndroidOemVendor = "xiaomi" | "samsung" | "oppo" | "vivo" | "oneplus" | "generic";

export const ShieldCopy = {
  iosShieldOverlayTitle: "Taत्त्व Shield Active",
  iosShieldOverlayBody: (formattedAnnualBurn: string): string =>
    `You're reclaiming ${formattedAnnualBurn}/yr. Tap to swap this urge for a good habit.`,

  /** Standalone Google Play Prominent Disclosure (Oct 29, 2026 compliant) */
  androidProminentDisclosureTitle: "Accessibility Service Disclosure",
  androidProminentDisclosureBody:
    "Taत्त्व uses Android's AccessibilityService API strictly on-device to detect when you open Instagram Reels, YouTube Shorts, or TikTok feeds so it can block infinite scrolling while keeping your DMs and regular videos open. Taत्त्व never reads passwords, messages, or typing, never takes screenshots, and never sends Accessibility data off your device.",
  androidProminentDisclosureAgree: "Agree & Open Settings",
  androidProminentDisclosureDecline: "Not Now (Use Ledger Only)",

  heartbeatDegradedBanner:
    "Your phone paused Taत्त्व Shield in the background. Tap to restore blocking in 10 seconds.",

  oemFixInstructions: (vendor: AndroidOemVendor): readonly string[] => {
    switch (vendor) {
      case "xiaomi":
        return [
          "Open Security -> Autostart -> Enable Taत्त्व.",
          "Set Battery Saver for Taत्त्व to 'No restrictions'.",
          "Open Recents and tap the padlock icon on Taत्त्व.",
        ];
      case "samsung":
        return [
          "Open Settings -> Apps -> Taत्त्व -> Battery -> Unrestricted.",
          "Go to Battery & Device Care -> Background usage limits -> Add Taत्त्व to 'Never sleeping apps'.",
        ];
      case "oppo":
        return [
          "Enable 'Allow background activity' and 'Allow Auto Start-up' for Taत्त्व.",
          "Turn off 'Background freeze' and pin Taत्त्व in Recents.",
        ];
      case "vivo":
        return [
          "Open Settings -> Apps -> Taत्त्व -> Battery -> Allow high background power consumption.",
          "Enable Autostart for Taत्त्व.",
        ];
      case "oneplus":
        return [
          "Set Taत्त्व battery optimization to 'Don't optimize' and allow background activity.",
          "Lock Taत्त्व in Recents so OxygenOS does not revert it overnight.",
        ];
      case "generic":
        return [
          "Set Battery usage for Taत्त्व to 'Unrestricted' so Android never pauses your Shield.",
        ];
    }
  },
} as const;

export const ShieldTabCopy = {
  tabTitle: "Shield",
  statusActive: "Shield is active",
  statusOff: "Shield is off",
  statusNeedsPermission: "Shield needs permission",
  statusUnavailable: "Shield is not available in this build",
  enableToggle: "Block my trigger feeds",
  strictToggle: "Strict mode",
  strictNote: "Strict mode keeps the Shield on. Turning it off takes a 60-second urge pause first.",
  grantCta: "Grant Permission",
  rulesHeader: "What gets blocked",
  iosEditSelection: "Edit Locked Apps",
  repairCta: "Repair Shield",
  oemHeader: "Keep Shield alive",
  oemOpenStep: "Open Setting",
  oemNoDeepLink: "Open your phone's Settings app and follow the step above.",
  overlayPrimaryButton: "Tap to Swap Habit",
  disclosureFooter: "You can turn this off anytime in Android Accessibility settings.",
} as const;
