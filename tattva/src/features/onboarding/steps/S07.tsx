import { View } from "react-native";

import { TriggerWindowOptions } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { canContinue, toggleMember } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Trigger windows. Each one becomes a daily reminder time and a swap opportunity. */
export function S07({ answers, patch, next }: StepProps) {
  return (
    <StepScaffold step="S07" continueDisabled={!canContinue("S07", answers)} onContinue={next}>
      <View style={{ gap: Spacing.md }}>
        {TriggerWindowOptions.map((option) => (
          <ChoiceRow
            key={option.id}
            testID={`trigger-${option.id}`}
            label={option.label}
            selected={answers.triggerWindows.includes(option.id)}
            onPress={() => patch({ triggerWindows: toggleMember(answers.triggerWindows, option.id) })}
          />
        ))}
      </View>
    </StepScaffold>
  );
}
