import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Store identifiers are placeholders until the real App Store / Play Console
 * records exist. Changing them later changes the App Group, CloudKit container
 * and Play package, so settle them before the first store upload.
 */
const IOS_BUNDLE_ID = "app.tattva.detox";
const ANDROID_PACKAGE = "app.tattva.detox";
const APP_GROUP = `group.${IOS_BUNDLE_ID}`;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Taत्त्व",
  slug: "tattva",
  scheme: "tattva",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "dark",
  backgroundColor: "#0A0A0C",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: IOS_BUNDLE_ID,
    // Signing needs the owner's team. Unset is fine for prebuild and Expo config.
    ...(process.env["APPLE_TEAM_ID"] ? { appleTeamId: process.env["APPLE_TEAM_ID"] } : {}),
    supportsTablet: false,
    entitlements: {
      "com.apple.developer.family-controls": true,
      "com.apple.security.application-groups": [APP_GROUP],
      "com.apple.developer.icloud-container-identifiers": [`iCloud.${IOS_BUNDLE_ID}`],
      "com.apple.developer.icloud-services": ["CloudKit"],
    },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // Without this, animations stay at 60 fps on ProMotion iPhones.
      CADisableMinimumFrameDurationOnPhone: true,
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    // Google's automatic backup would upload the database without its key. The Vault has encrypted backup.
    allowBackup: false,
    adaptiveIcon: {
      backgroundColor: "#0A0A0C",
      foregroundImage: "./assets/android-icon-foreground.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    permissions: [
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.FOREGROUND_SERVICE",
      "android.permission.FOREGROUND_SERVICE_SPECIAL_USE",
      "android.permission.RECEIVE_BOOT_COMPLETED",
    ],
    // Added by the Expo template and libraries. The app uses none of them.
    blockedPermissions: [
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
    ],
  },
  plugins: [
    ["expo-splash-screen", { backgroundColor: "#0A0A0C", image: "./assets/splash-icon.png", imageWidth: 180 }],
    "expo-secure-store",
    ["expo-sqlite", { useSQLCipher: true }],
    "expo-localization",
    "expo-sharing",
    "expo-notifications",
    [
      "expo-build-properties",
      {
        android: { minSdkVersion: 29 },
        ios: { deploymentTarget: "17.0" },
      },
    ],
    ["@bacons/apple-targets", { root: "./modules/ios-shield/targets" }],
    "./modules/android-shield/app.plugin.js",
  ],
  extra: {
    appGroup: APP_GROUP,
  },
});
