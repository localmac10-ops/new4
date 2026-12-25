import { createNativeCloudBackupPort, type CloudBackupPort } from "./CloudBackupPort.ts";

const drive = createNativeCloudBackupPort("Google Drive");

/**
 * Android: Google Drive appDataFolder under the non-sensitive drive.appdata scope (modules/android-shield, TattvaCloudBackup).
 * Google refuses every call until an OAuth client exists for this package and signing key, so a build
 * has to opt in. Otherwise the Vault would offer a backup that fails, and Erase All Data would stop on it.
 */
export const DriveAppDataSync: CloudBackupPort = {
  ...drive,
  isAvailable: async () => process.env.EXPO_PUBLIC_TATTVA_DRIVE_BACKUP === "1" && drive.isAvailable(),
};
