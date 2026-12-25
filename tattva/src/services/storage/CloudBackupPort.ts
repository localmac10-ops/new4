import { CloudBackupBridge } from "../native-bridge/CloudBackupBridge.ts";
import { base64ToBytes, bytesToBase64 } from "./BackupCodec.ts";

/** One encrypted blob in the user's own cloud. Implemented by CloudKitSync (iOS) and DriveAppDataSync (Android). */
export interface CloudBackupPort {
  readonly providerLabel: string;
  isAvailable(): Promise<boolean>;
  upload(encryptedBlob: Uint8Array): Promise<void>;
  download(): Promise<Uint8Array | null>;
  remove(): Promise<void>;
}

/** Both platforms expose the same native contract, so the transports differ only in label. */
export function createNativeCloudBackupPort(providerLabel: string): CloudBackupPort {
  return {
    providerLabel,
    isAvailable: async () => (CloudBackupBridge === null ? false : CloudBackupBridge.isAvailable()),
    upload: async (blob) => {
      if (CloudBackupBridge === null) throw new Error("Cloud backup is not available on this device");
      await CloudBackupBridge.upload(bytesToBase64(blob));
    },
    download: async () => {
      if (CloudBackupBridge === null) return null;
      const base64 = await CloudBackupBridge.download();
      return base64 === null ? null : base64ToBytes(base64);
    },
    remove: async () => {
      if (CloudBackupBridge !== null) await CloudBackupBridge.remove();
    },
  };
}
