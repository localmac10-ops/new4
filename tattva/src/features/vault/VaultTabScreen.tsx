import Constants from "expo-constants";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { BrandCopy } from "../../core/copy/BrandCopy.ts";
import { HabitCatalog, REQUIRED_HABIT_COUNT } from "../../core/copy/HabitCatalog.ts";
import { LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import { VaultCopy } from "../../core/copy/VaultCopy.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { ChoiceRow, PrimaryButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { openManageSubscriptions } from "../../services/commerce/SubscriptionLinks.ts";
import { LegalLinkButtons } from "../paywall/LegalLinkButtons.tsx";
import { useGate } from "../paywall/PaywallGate.tsx";
import { BackupManager } from "./BackupManager.tsx";
import { useShareReceipt } from "./ShareReceiptExporter.tsx";

export function VaultTabScreen() {
  const app = useApp();
  const gate = useGate();
  const shareReceipt = useShareReceipt();
  const { snapshot } = app;
  const [editing, setEditing] = useState(false);
  const [draftIds, setDraftIds] = useState<readonly string[]>([]);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const startEditing = () => {
    setDraftIds(snapshot.habits.map((h) => h.id));
    setEditing(true);
  };

  const toggleDraft = (id: string) => {
    if (draftIds.includes(id)) {
      setDraftIds(draftIds.filter((x) => x !== id));
      return;
    }
    // More than three habits is a paid extra.
    if (draftIds.length >= REQUIRED_HABIT_COUNT && !gate.allow("extraHabitGate")) return;
    setDraftIds([...draftIds, id]);
  };

  const saveHabits = async () => {
    await app.replaceHabits(HabitCatalog.filter((h) => draftIds.includes(h.id)));
    setEditing(false);
  };

  const restore = async () => {
    setMessage((await app.restorePurchases()) ? null : PaywallCopy.restoreNothingFound);
  };

  const erase = async () => {
    setEraseOpen(false);
    try {
      // Clears the encrypted database, the cloud backup, reminders and blocking, then returns to onboarding.
      await app.eraseEverything();
    } catch {
      setMessage(VaultCopy.genericError);
    }
  };

  const androidPackage = Constants.expoConfig?.android?.package ?? "";

  return (
    <View style={styles.root} testID="vault-tab">
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Txt variant="headline">{VaultCopy.tabTitle}</Txt>

        <Txt variant="title">{VaultCopy.habitsHeader}</Txt>
        {editing ? (
          <View style={styles.stack}>
            {HabitCatalog.map((habit) => (
              <ChoiceRow
                key={habit.id}
                testID={`vault-habit-${habit.id}`}
                label={habit.title}
                detail={LedgerHomeCopy.habitMinutes(habit.minutes)}
                selected={draftIds.includes(habit.id)}
                onPress={() => toggleDraft(habit.id)}
              />
            ))}
            {draftIds.length === 0 ? <Txt color="accentTattva">{VaultCopy.habitsMinNote}</Txt> : null}
            <PrimaryButton
              testID="vault-habits-save"
              label={VaultCopy.habitsSaveCta}
              disabled={draftIds.length === 0}
              onPress={() => void saveHabits()}
            />
          </View>
        ) : (
          <View style={styles.stack}>
            {snapshot.habits.map((habit) => (
              <Txt key={habit.id} color="textSecondary">
                {habit.title}
              </Txt>
            ))}
            <SecondaryButton testID="vault-habits-edit" label={VaultCopy.habitsEditCta} onPress={startEditing} />
          </View>
        )}

        <Txt variant="title">{VaultCopy.backupHeader}</Txt>
        <BackupManager />

        {shareReceipt.available ? (
          <>
            <Txt variant="title">{VaultCopy.shareHeader}</Txt>
            <SecondaryButton
              testID="vault-share"
              label={VaultCopy.shareReceiptCta}
              onPress={() => void shareReceipt.share().catch(() => setMessage(VaultCopy.genericError))}
            />
          </>
        ) : null}

        <Txt variant="title">{VaultCopy.subscriptionHeader}</Txt>
        <SecondaryButton
          label={VaultCopy.manageSubscriptionCta}
          onPress={() => void openManageSubscriptions(androidPackage).catch(() => setMessage(VaultCopy.genericError))}
        />
        <SecondaryButton label={VaultCopy.restorePurchasesCta} onPress={() => void restore()} />
        <Txt variant="caption" color="textMuted">
          {BrandCopy.subscriptionDisclosure}
        </Txt>

        <Txt variant="title">{VaultCopy.privacyHeader}</Txt>
        <View style={styles.legal}>
          <LegalLinkButtons />
        </View>
        <PrimaryButton testID="vault-erase" label={VaultCopy.eraseCta} tone="accentBurned" onPress={() => setEraseOpen(true)} />
        {message === null ? null : (
          <Txt color="accentTattva" testID="vault-message">
            {message}
          </Txt>
        )}
        <Txt variant="caption" color="textMuted">
          {BrandCopy.nonMedicalDisclaimer}
        </Txt>
      </ScrollView>

      <Sheet visible={eraseOpen} onRequestClose={() => setEraseOpen(false)} testID="erase-sheet">
        <Txt variant="title">{VaultCopy.eraseConfirmTitle}</Txt>
        <Txt color="textSecondary">{VaultCopy.eraseConfirmBody}</Txt>
        <PrimaryButton testID="erase-confirm" label={VaultCopy.eraseConfirmCta} tone="accentBurned" onPress={() => void erase()} />
        <SecondaryButton label={VaultCopy.eraseCancel} onPress={() => setEraseOpen(false)} />
      </Sheet>
      {shareReceipt.canvas}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: Spacing.xxl, gap: Spacing.lg },
  stack: { gap: Spacing.md },
  legal: { flexDirection: "row", gap: Spacing.xl },
});
