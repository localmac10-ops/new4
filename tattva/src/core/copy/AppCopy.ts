/** Shell-level copy: loading, fatal errors, reminders and legal link targets. */
export const AppCopy = {
  loadFailedTitle: "Taत्त्व could not open your encrypted Ledger.",
  loadFailedBody: "Nothing was changed. Close the app and open it again.",
  loadRetry: "Try Again",
  linkNotConfigured: "This link is not set up in this build.",
} as const;

export const ReminderCopy = {
  channelName: "Reminders",
  triggerTitle: "Taत्त्व",
  triggerBody: "This is your usual trigger window. One habit swap now keeps your cash.",
  trialEndingTitle: "Your free trial ends tomorrow",
  trialEndingBody: "Your Taत्त्व trial converts to a paid plan in about 24 hours. Cancel anytime in your store account settings.",
} as const;

/**
 * Store-required legal pages. Injected at build time; a link with no URL is
 * shown but does nothing, so set both before a store build.
 */
export const LegalLinks = {
  privacy: process.env.EXPO_PUBLIC_TATTVA_PRIVACY_URL,
  terms: process.env.EXPO_PUBLIC_TATTVA_TERMS_URL,
} as const;
