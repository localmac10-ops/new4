import { View } from "react-native";

import { BrandCopy } from "../../../core/copy/BrandCopy.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { calculateAnnualCashBurn, calculateLifetimeYearsLost } from "../../../core/math/LedgerCalculator.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";
import { DotGrid } from "../components/Visuals.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Burn reveal, computed only from the user's own answers. */
export function S13({ profile, money, next }: StepProps) {
  const scrolls = profile.dailyScrollHours > 0;
  const lifetimeYears = scrolls ? calculateLifetimeYearsLost(profile.dailyScrollHours, profile.age) : null;
  return (
    <StepScaffold step="S13" onContinue={next}>
      <View style={{ gap: Spacing.lg }}>
        <Txt variant="title" color="accentBurned" testID="s13-reveal">
          {OnboardingDetailCopy.s13Reveal(money(calculateAnnualCashBurn(profile)), lifetimeYears)}
        </Txt>
        {lifetimeYears === null ? null : (
          <>
            <DotGrid totalYears={Math.max(10, 80 - profile.age)} lostYears={lifetimeYears} />
            <Txt variant="caption" color="textSecondary">
              {OnboardingDetailCopy.s13DotGridCaption}
            </Txt>
          </>
        )}
        {profile.weeklyCashSpend > 0 ? null : (
          <Txt variant="caption" color="textSecondary">
            {OnboardingDetailCopy.s13FocusValueNote}
          </Txt>
        )}
        <Txt variant="caption" color="textMuted">
          {BrandCopy.nonMedicalDisclaimer}
        </Txt>
      </View>
    </StepScaffold>
  );
}
