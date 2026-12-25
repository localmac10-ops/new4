import { View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { currencyDefaults } from "../../../core/math/CurrencyDefaults.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Stepper } from "../../../core/ui/Controls.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Weekly spend in the device currency. The step size comes from the currency table. */
export function S06({ answers, patch, next, profile, money }: StepProps) {
  const step = currencyDefaults(profile.currencyCode).weeklySpendStep;
  return (
    <StepScaffold step="S06" onContinue={next}>
      <View style={{ gap: Spacing.sm, marginTop: Spacing.xl }}>
        <Stepper
          testID="s06-spend"
          value={answers.weeklyCashSpend}
          step={step}
          min={step}
          max={step * 200}
          onChange={(weeklyCashSpend) => patch({ weeklyCashSpend })}
          formatValue={money}
        />
        <Txt color="textSecondary" center>
          {OnboardingDetailCopy.s06PerWeek}
        </Txt>
      </View>
    </StepScaffold>
  );
}
