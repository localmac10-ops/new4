import { requireOptionalNativeModule } from "expo";

/**
 * Native module `TattvaCloudBackup`. Stores exactly one opaque blob per user:
 * iOS in the private CloudKit database, Android in Google Drive `appDataFolder`
 * (`drive.appdata` scope). The blob is already encrypted by BackupCodec; the
 * native side never sees plaintext.
 */
export interface CloudBackupNativeModule {
  /** iOS: iCloud account present. Android: Google Play services present. */
  isAvailable(): Promise<boolean>;
  upload(base64Blob: string): Promise<void>;
  /** Null when no backup exists. */
  download(): Promise<string | null>;
  remove(): Promise<void>;
}

export const CloudBackupBridge: CloudBackupNativeModule | null =
  requireOptionalNativeModule<CloudBackupNativeModule>("TattvaCloudBackup");
