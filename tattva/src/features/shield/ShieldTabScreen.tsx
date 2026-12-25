import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { OnboardingDetailCopy } from "../../core/copy/OnboardingCopy.ts";
import { ShieldTabCopy } from "../../core/copy/ShieldCopy.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { PrimaryButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Card } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { ShieldBridge } from "../../services/native-bridge/ShieldBridge.ts";
import type { FeedRules } from "../../services/storage/StoreTypes.ts";
import { UrgePanicModal } from "../ledger/UrgePanicModal.tsx";
import { ToggleRow } from "../onboarding/components/Visuals.tsx";
import { useGate } from "../paywall/PaywallGate.tsx";
import { OemFixWizard } from "./OemFixWizard.tsx";
import { ProminentDisclosureDialog } from "./ProminentDisclosureDialog.tsx";

type PendingOff = "shield" | "strict" | null;

export function ShieldTabScreen() {
  const app = useApp();
  const gate = useGate();
  const { settings } = app.snapshot;
  const status = app.shieldStatus;
  const android = app.env.platform === "android";
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  /** What the 60-second pause will turn off once it is finished. */
  const [pendingOff, setPendingOff] = useState<PendingOff>(null);

  const available = ShieldBridge !== null;
  const approved = status.authorization === "approved";
  const statusLabel = !available
    ? ShieldTabCopy.statusUnavailable
    : !approved
      ? ShieldTabCopy.statusNeedsPermission
      : settings.shieldEnabled && status.blockingActive
        ? ShieldTabCopy.statusActive
        : ShieldTabCopy.statusOff;

  const requestAuthorization = async () => {
    const result = await ShieldBridge?.requestAuthorization().catch(() => "denied" as const);
    if (result === "approved" || result === "denied") app.analytics.track({ name: "shield_permission", result });
    await app.refreshShieldStatus();
  };

  const grant = () => {
    // Android never opens Accessibility settings before the disclosure is accepted.
    if (android && !status.prominentDisclosureAccepted) setDisclosureOpen(true);
    else void requestAuthorization();
  };

  const setShield = async (enabled: boolean) => {
    await ShieldBridge?.setBlockingEnabled(enabled).catch(() => undefined);
    await app.updateSettings({ shieldEnabled: enabled });
    await app.refreshShieldStatus();
  };

  const onShieldToggle = (enabled: boolean) => {
    if (enabled) {
      if (!gate.allow("lapsedWinback")) return;
      if (!approved) grant();
      else void setShield(true);
      return;
    }
    if (settings.strictMode) setPendingOff("shield");
    else void setShield(false);
  };

  const onStrictToggle = (enabled: boolean) => {
    if (enabled) {
      if (gate.allow("strictModeGate")) void app.updateSettings({ strictMode: true });
      return;
    }
    setPendingOff("strict");
  };

  const setRules = (feedRules: FeedRules) => {
    void ShieldBridge?.setAndroidFeedRules(feedRules).catch(() => undefined);
    void app.updateSettings({ feedRules });
  };

  const rules = settings.feedRules;

  return (
    <View style={styles.root} testID="shield-tab">
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Txt variant="headline">{ShieldTabCopy.tabTitle}</Txt>
        <Card>
          <Txt variant="title" color={statusLabel === ShieldTabCopy.statusActive ? "accentReclaimed" : "textPrimary"} testID="shield-status">
            {statusLabel}
          </Txt>
          {available && !approved ? <PrimaryButton label={ShieldTabCopy.grantCta} onPress={grant} /> : null}
        </Card>

        <ToggleRow
          testID="shield-enable"
          label={ShieldTabCopy.enableToggle}
          value={settings.shieldEnabled}
          disabled={!available}
          onChange={onShieldToggle}
        />
        <ToggleRow
          testID="shield-strict"
          label={ShieldTabCopy.strictToggle}
          note={ShieldTabCopy.strictNote}
          value={settings.strictMode}
          disabled={!available}
          onChange={onStrictToggle}
        />

        <Txt variant="title">{ShieldTabCopy.rulesHeader}</Txt>
        {android ? (
          <>
            <ToggleRow label={OnboardingDetailCopy.s18AndroidInstagram} value={rules.instagramReels} onChange={(instagramReels) => setRules({ ...rules, instagramReels })} />
            <ToggleRow label={OnboardingDetailCopy.s18AndroidYoutube} value={rules.youtubeShorts} onChange={(youtubeShorts) => setRules({ ...rules, youtubeShorts })} />
            <ToggleRow label={OnboardingDetailCopy.s18AndroidTiktok} value={rules.tiktok} onChange={(tiktok) => setRules({ ...rules, tiktok })} />
            <ToggleRow
              label={OnboardingDetailCopy.s18AndroidGrace}
              note={OnboardingDetailCopy.s18AndroidGraceNote}
              value={rules.friendSentReelGrace}
              onChange={(friendSentReelGrace) => setRules({ ...rules, friendSentReelGrace })}
            />
            <Txt variant="title">{ShieldTabCopy.oemHeader}</Txt>
            <OemFixWizard />
          </>
        ) : (
          <>
            <SecondaryButton
              label={ShieldTabCopy.iosEditSelection}
              disabled={!available || !approved}
              onPress={() => void ShieldBridge?.presentActivityPicker().catch(() => undefined)}
            />
            <Txt variant="caption" color="textSecondary">
              {OnboardingDetailCopy.s18IosWebNote}
            </Txt>
          </>
        )}

        <SecondaryButton
          testID="shield-repair"
          label={ShieldTabCopy.repairCta}
          disabled={!available}
          onPress={() => {
            app.analytics.track({ name: "shield_repair_tapped" });
            void ShieldBridge?.repair()
              .catch(() => undefined)
              .then(() => app.refreshShieldStatus());
          }}
        />
      </ScrollView>

      <ProminentDisclosureDialog
        visible={disclosureOpen}
        onAgree={() => {
          setDisclosureOpen(false);
          void (async () => {
            await ShieldBridge?.setProminentDisclosureAccepted(true);
            await requestAuthorization();
          })().catch(() => undefined);
        }}
        onDecline={() => {
          setDisclosureOpen(false);
          void ShieldBridge?.setProminentDisclosureAccepted(false).catch(() => undefined);
        }}
      />
      <UrgePanicModal
        visible={pendingOff !== null}
        onCancel={() => setPendingOff(null)}
        onComplete={() => {
          const target = pendingOff;
          setPendingOff(null);
          if (target === "shield") void setShield(false);
          if (target === "strict") void app.updateSettings({ strictMode: false });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: Spacing.xxl, gap: Spacing.lg },
});
