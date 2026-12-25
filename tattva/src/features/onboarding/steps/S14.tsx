import { HabitCatalog } from "../../../core/copy/HabitCatalog.ts";
import { ProductCopy } from "../../../core/copy/LedgerCopy.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { calculateSwapCash } from "../../../core/math/LedgerCalculator.ts";
import { Card } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

const EXAMPLE_HABIT = HabitCatalog.find((h) => h.id === "walk_15") ?? HabitCatalog[0];

/** The swap equation in the user's own numbers: one use skipped, or for reels-only users the minutes of a walk. */
export function S14({ profile, money, next }: StepProps) {
  const swap = profile.nicotineProduct === null ? EXAMPLE_HABIT.title : ProductCopy[profile.nicotineProduct].oneSkipped;
  return (
    <StepScaffold step="S14" onContinue={next}>
      <Card>
        <Txt variant="title" color="accentReclaimed" center testID="s14-equation">
          {OnboardingDetailCopy.s14Equation(swap, money(calculateSwapCash(profile, EXAMPLE_HABIT.minutes)))}
        </Txt>
      </Card>
    </StepScaffold>
  );
}
