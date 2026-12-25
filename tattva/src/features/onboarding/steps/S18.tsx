import { useState } from "react";
import { View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { PrimaryButton, SecondaryButton } from "../../../core/ui/Buttons.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { BLOCKER_IN_BUILD, ShieldBridge, type IosSelectionSummary } from "../../../services/native-bridge/ShieldBridge.ts";
import { OemFixWizard } from "../../shield/OemFixWizard.tsx";
import { ToggleRow } from "../components/Visuals.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/**
 * What to lock.
 * iOS: the system FamilyActivityPicker (app choices stay opaque tokens).
 * Android: per-feed toggles, the friend-sent Reel grace rule and the OEM quick check.
 */
export function S18({ platform, answers, patch, next }: StepProps) {
  const [iosSelection, setIosSelection] = useState<IosSelectionSummary | null>(null);
  const [oemOpen, setOemOpen] = useState(false);

  if (answers.shieldChoice === "skipped") {
    return (
      <StepScaffold step="S18" footer={<PrimaryButton testID="step-continue" label={OnboardingDetailCopy.s17IosMockContinue} onPress={next} />}>
        <Txt color="textSecondary">
          {BLOCKER_IN_BUILD ? OnboardingDetailCopy.s18ShieldSkippedNote : OnboardingDetailCopy.noBlockerNote}
        </Txt>
      </StepScaffold>
    );
  }

  const save = () => {
    // Rules only. Blocking starts in completeOnboarding: someone who leaves at the paywall
    // has no Shield tab, so they could not turn it off again.
    if (platform === "android") void ShieldBridge?.setAndroidFeedRules(answers.feedRules).catch(() => undefined);
    next();
  };

  if (platform === "android") {
    const rules = answers.feedRules;
    return (
      <StepScaffold step="S18" onContinue={save}>
        <View style={{ gap: Spacing.md }}>
          <ToggleRow
            testID="rule-instagram"
            label={OnboardingDetailCopy.s18AndroidInstagram}
            value={rules.instagramReels}
            onChange={(instagramReels) => patch({ feedRules: { ...rules, instagramReels } })}
          />
          <ToggleRow
            testID="rule-youtube"
            label={OnboardingDetailCopy.s18AndroidYoutube}
            value={rules.youtubeShorts}
            onChange={(youtubeShorts) => patch({ feedRules: { ...rules, youtubeShorts } })}
          />
          <ToggleRow
            testID="rule-tiktok"
            label={OnboardingDetailCopy.s18AndroidTiktok}
            value={rules.tiktok}
            onChange={(tiktok) => patch({ feedRules: { ...rules, tiktok } })}
          />
          <ToggleRow
            testID="rule-grace"
            label={OnboardingDetailCopy.s18AndroidGrace}
            note={OnboardingDetailCopy.s18AndroidGraceNote}
            value={rules.friendSentReelGrace}
            onChange={(friendSentReelGrace) => patch({ feedRules: { ...rules, friendSentReelGrace } })}
          />
          <SecondaryButton label={OnboardingDetailCopy.s18AndroidOemCheck} onPress={() => setOemOpen((open) => !open)} />
          {oemOpen ? <OemFixWizard /> : null}
        </View>
      </StepScaffold>
    );
  }

  const pick = async () => {
    const summary = await ShieldBridge?.presentActivityPicker().catch(() => undefined);
    if (summary !== undefined) setIosSelection(summary);
  };

  return (
    <StepScaffold step="S18" onContinue={save}>
      <View style={{ gap: Spacing.md }}>
        <SecondaryButton testID="s18-pick" label={OnboardingDetailCopy.s18IosPickCta} onPress={() => void pick()} />
        {iosSelection === null ? null : (
          <Txt variant="bodyBold" color="accentReclaimed">
            {OnboardingDetailCopy.s18IosPicked(
              iosSelection.applicationCount,
              iosSelection.categoryCount,
              iosSelection.webDomainCount,
            )}
          </Txt>
        )}
        <Txt variant="caption" color="textSecondary">
          {OnboardingDetailCopy.s18IosWebNote}
        </Txt>
      </View>
    </StepScaffold>
  );
}
