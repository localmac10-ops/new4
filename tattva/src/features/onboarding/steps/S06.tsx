import { View } from "react-native";

import { ProductCopy, UseCopy } from "../../../core/copy/LedgerCopy.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { currencyDefaults } from "../../../core/math/CurrencyDefaults.ts";
import { MAX_DAILY_USES } from "../../../core/math/LedgerCalculator.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Stepper } from "../../../core/ui/Controls.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Daily use, and weekly spend in the device currency. The spend step size comes from the currency table. */
export function S06({ answers, patch, next, profile, money }: StepProps) {
  const step = currencyDefaults(profile.currencyCode).weeklySpendStep;
  return (
    <StepScaffold step="S06" onContinue={next}>
      <View style={{ gap: Spacing.sm, marginTop: Spacing.xl }}>
        <Txt color="textSecondary" center>
          {UseCopy.dailyQuestion(ProductCopy[profile.nicotineProduct ?? "vapes"].plural)}
        </Txt>
        <Stepper
          testID="s06-daily"
          value={answers.dailyUses}
          step={1}
          min={1}
          max={MAX_DAILY_USES}
          onChange={(dailyUses) => patch({ dailyUses })}
          formatValue={(v) => `${v}`}
        />
        <Txt color="textSecondary" center>
          {OnboardingDetailCopy.s06PerWeek}
        </Txt>
        <Stepper
          testID="s06-spend"
          value={answers.weeklyCashSpend}
          step={step}
          min={step}
          max={step * 200}
          onChange={(weeklyCashSpend) => patch({ weeklyCashSpend })}
          formatValue={money}
        />
      </View>
    </StepScaffold>
  );
}
