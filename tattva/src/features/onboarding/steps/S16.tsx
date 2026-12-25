import { useMemo } from "react";
import { View } from "react-native";

import { resetDateMs } from "../../../shell/AppLogic.ts";
import { REQUIRED_HABIT_COUNT } from "../../../core/copy/HabitCatalog.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { projectSavings } from "../../../core/math/LedgerCalculator.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Card } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Reset date (today plus the taper length) and what three swaps a day would reclaim. */
export function S16({ profile, money, locale, next }: StepProps) {
  const dateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
        new Date(resetDateMs(Date.now(), profile.targetQuitWeeks)),
      ),
    [locale, profile.targetQuitWeeks],
  );
  return (
    <StepScaffold step="S16" onContinue={next}>
      <Card>
        <Txt variant="title" color="accentTattva" testID="s16-date">
          {OnboardingDetailCopy.s16ResetDate(dateLabel)}
        </Txt>
        <View style={{ gap: Spacing.xs }}>
          <Txt variant="bodyBold" color="accentReclaimed">
            {OnboardingDetailCopy.s16Day30(money(projectSavings(profile, REQUIRED_HABIT_COUNT, 30)))}
          </Txt>
          <Txt variant="bodyBold" color="accentReclaimed">
            {OnboardingDetailCopy.s16Year1(money(projectSavings(profile, REQUIRED_HABIT_COUNT, 365)))}
          </Txt>
        </View>
        <Txt variant="caption" color="textSecondary">
          {OnboardingDetailCopy.s16ProjectionNote}
        </Txt>
      </Card>
    </StepScaffold>
  );
}
