import { BrandCopy } from "./BrandCopy.ts";

/**
 * Working drafts shown until the hosted pages exist (LegalLinks in AppCopy.ts).
 * They describe what the code does today. A lawyer has not reviewed them, and
 * they still need the publisher's legal name, contact address and governing law.
 */
export const LegalCopy = {
  draftNote: "Draft for review. The final version is published before launch.",
  privacy: [
    "Taत्त्व has no account and no sign-in. Your name, age, spending figures, habits, taper plan and Ledger stay on this phone in an encrypted database. The key is held in your phone's secure storage and never leaves it.",
    "On Android, Shield uses the AccessibilityService API to recognise the Reels, Shorts and TikTok feeds and close them. This happens on the phone. Screen content is not stored and is never sent anywhere.",
    "On iPhone, Shield uses Apple's Screen Time controls. Apple does not tell us which apps you chose.",
    "Backups are optional. They are encrypted with your passphrase on the phone, then saved to a file you choose or, where this version of the app offers it, to your own iCloud or Google Drive. We cannot read them or recover a lost passphrase.",
    "Purchases are handled by the App Store or Google Play. Superwall, our payments provider, receives purchase status and basic device details so it can unlock the app. We never see your card.",
    "Builds with analytics turned on send Mixpanel a short list of product events, such as which onboarding step was viewed or that a swap was logged. These events never include your name, age, amounts, habit names or anything from Shield.",
    "Erase All Local & Cloud Data in the Vault deletes your Ledger, settings and cloud backup. Backup files you exported yourself are yours to delete.",
    "Taत्त्व is for people aged 13 and over.",
  ],
  terms: [
    BrandCopy.nonMedicalDisclaimer,
    "If you are worried about addiction or withdrawal, speak to a doctor or another qualified professional.",
    "Cash saved and time reclaimed are estimates based on the figures you enter. They are not money held by us, and they are not financial advice.",
    "Annual and monthly plans renew automatically until you cancel. Cancel in your store account settings at least 24 hours before renewal. If a free trial is offered, you are charged when it ends unless you cancel first.",
    "Lifetime access is one payment for as long as the app is available. A streak restore is one payment that fills one missed day. It adds no cash or minutes to your Ledger.",
    "Refunds are handled by the App Store or Google Play under their own rules.",
    "Shield depends on how other apps and your phone's software behave, and both can change without notice. It can miss a feed or stop if the system closes it.",
  ],
} as const;
