import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { calculateCashUnit } from "../../../core/math/LedgerCalculator.ts";
import { Card } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** The swap equation with the user's real cash unit. */
export function S14({ profile, money, next }: StepProps) {
  return (
    <StepScaffold step="S14" onContinue={next}>
      <Card>
        <Txt variant="title" color="accentReclaimed" center testID="s14-equation">
          {OnboardingDetailCopy.s14Equation(money(calculateCashUnit(profile)))}
        </Txt>
      </Card>
    </StepScaffold>
  );
}
