import * as Crypto from "expo-crypto";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { VaultCopy } from "../../core/copy/VaultCopy.ts";
import { Colors } from "../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../core/tokens/Spacing.ts";
import { Typography } from "../../core/tokens/Typography.ts";
import { SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { BackupDecryptError, decodeBackup, encodeBackup, MIN_PASSPHRASE_LENGTH } from "../../services/storage/BackupCodec.ts";
import { SnapshotFormatError } from "../../services/storage/SnapshotValidation.ts";

const BACKUP_FILE_NAME = "tattva-backup.enc";

/**
 * Passphrase-encrypted backup to a file or to the user's own cloud. The same
 * sealed blob is used for both; plaintext never leaves the device and the
 * passphrase is never stored.
 */
export function BackupManager() {
  const app = useApp();
  const { cloud, snapshot } = app;
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [cloudAvailable, setCloudAvailable] = useState(false);
  const filesAvailable = Platform.OS !== "web";

  useEffect(() => {
    let cancelled = false;
    void cloud.isAvailable().then((ok) => {
      if (!cancelled) setCloudAvailable(ok);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [cloud]);

  const run = async (work: () => Promise<string>) => {
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) {
      setMessage(VaultCopy.passphraseTooShort);
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await work());
    } catch (error) {
      setMessage(
        error instanceof BackupDecryptError || error instanceof SnapshotFormatError
          ? VaultCopy.restoreWrongPassphrase
          : VaultCopy.genericError,
      );
    } finally {
      setBusy(false);
    }
  };

  const seal = () => encodeBackup(snapshot, passphrase, Crypto.getRandomBytes, Date.now());

  const restore = async (blob: Uint8Array, target: "file" | "cloud") => {
    const decoded = await decodeBackup(blob, passphrase);
    await app.importSnapshot(decoded.snapshot);
    app.analytics.track({ name: "backup_restored", target });
    return VaultCopy.restoreDone;
  };

  const exportFile = () =>
    run(async () => {
      const file = new File(Paths.cache, BACKUP_FILE_NAME);
      await file.write(await seal());
      await Sharing.shareAsync(file.uri, { mimeType: "application/octet-stream" });
      app.analytics.track({ name: "backup_exported", target: "file" });
      return VaultCopy.backupDone;
    });

  const importFile = () =>
    run(async () => {
      const picked = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: false });
      const asset = picked.assets?.[0];
      if (picked.canceled || asset === undefined) return "";
      return restore(await new File(asset.uri).bytes(), "file");
    });

  const cloudBackup = () =>
    run(async () => {
      await cloud.upload(await seal());
      await app.updateSettings({ lastCloudBackupMs: Date.now() });
      app.analytics.track({ name: "backup_exported", target: "cloud" });
      return VaultCopy.backupDone;
    });

  const cloudRestore = () =>
    run(async () => {
      const blob = await cloud.download();
      return blob === null ? VaultCopy.restoreNoBackup : restore(blob, "cloud");
    });

  const lastBackup = snapshot.settings.lastCloudBackupMs;

  return (
    <View style={styles.stack} testID="backup-manager">
      <Txt variant="caption" color="textSecondary">
        {VaultCopy.backupNote}
      </Txt>
      <TextInput
        testID="backup-passphrase"
        value={passphrase}
        onChangeText={setPassphrase}
        placeholder={VaultCopy.passphraseLabel}
        placeholderTextColor={Colors.textMuted}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      {filesAvailable ? (
        <>
          <SecondaryButton testID="backup-export" label={VaultCopy.exportFileCta} disabled={busy} onPress={() => void exportFile()} />
          <SecondaryButton testID="backup-import" label={VaultCopy.importFileCta} disabled={busy} onPress={() => void importFile()} />
        </>
      ) : null}
      {cloudAvailable ? (
        <>
          <SecondaryButton label={VaultCopy.cloudBackupCta(cloud.providerLabel)} disabled={busy} onPress={() => void cloudBackup()} />
          <SecondaryButton label={VaultCopy.cloudRestoreCta(cloud.providerLabel)} disabled={busy} onPress={() => void cloudRestore()} />
          {lastBackup === null ? null : (
            <Txt variant="caption" color="textSecondary">
              {VaultCopy.lastCloudBackup(new Intl.DateTimeFormat(app.env.locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(lastBackup)))}
            </Txt>
          )}
        </>
      ) : (
        <Txt variant="caption" color="textMuted">
          {VaultCopy.cloudUnavailable(cloud.providerLabel)}
        </Txt>
      )}
      {message === null || message === "" ? null : (
        <Txt color="accentTattva" testID="backup-message">
          {message}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.md },
  input: {
    ...Typography.body,
    color: Colors.textPrimary,
    minHeight: 52,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.bgElevated,
    paddingHorizontal: Spacing.lg,
  },
});
