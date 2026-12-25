import { createNativeCloudBackupPort } from "./CloudBackupPort.ts";

/** Android: Google Drive appDataFolder under the non-sensitive drive.appdata scope (modules/android-shield, TattvaCloudBackup). */
export const DriveAppDataSync = createNativeCloudBackupPort("Google Drive");
