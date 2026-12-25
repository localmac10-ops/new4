import { HabitCatalog } from "../../../core/copy/HabitCatalog.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { WidgetPreview } from "../components/Visuals.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Widget preview using the first habit the user picked. */
export function S20({ answers, money, platform, next }: StepProps) {
  const habit = HabitCatalog.find((h) => h.id === answers.habitIds[0]) ?? HabitCatalog[0];
  return (
    <StepScaffold
      step="S20"
      onContinue={next}
      {...(platform === "android" ? { headline: OnboardingDetailCopy.s20AndroidHeadline } : {})}
    >
      <WidgetPreview savedLabel={money(0)} buttonLabel={OnboardingDetailCopy.s20WidgetButton(habit.title)} />
    </StepScaffold>
  );
}
