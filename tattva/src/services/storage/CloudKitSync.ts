import { createNativeCloudBackupPort } from "./CloudBackupPort.ts";

/** iOS: the user's private CloudKit database (modules/ios-shield, TattvaCloudBackup). */
export const CloudKitSync = createNativeCloudBackupPort("iCloud");
