import { View } from "react-native";

import { HabitCatalog } from "../../../core/copy/HabitCatalog.ts";
import { LedgerHomeCopy } from "../../../core/copy/LedgerCopy.ts";
import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { canContinue, toggleHabit } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Exactly three replacement habits. A fourth tap is ignored until one is released. */
export function S15({ answers, patch, next }: StepProps) {
  return (
    <StepScaffold step="S15" continueDisabled={!canContinue("S15", answers)} onContinue={next}>
      <View style={{ gap: Spacing.md }}>
        <Txt variant="caption" color="accentTattva" testID="s15-count">
          {OnboardingDetailCopy.s15Picked(answers.habitIds.length)}
        </Txt>
        {HabitCatalog.map((habit) => (
          <ChoiceRow
            key={habit.id}
            testID={`habit-${habit.id}`}
            label={habit.title}
            detail={LedgerHomeCopy.habitMinutes(habit.minutes)}
            selected={answers.habitIds.includes(habit.id)}
            onPress={() => patch({ habitIds: toggleHabit(answers.habitIds, habit.id) })}
          />
        ))}
      </View>
    </StepScaffold>
  );
}
