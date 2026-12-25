import { View } from "react-native";

import { SymptomOptions } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { canContinue, toggleMember } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

export function S10({ answers, patch, next }: StepProps) {
  return (
    <StepScaffold step="S10" continueDisabled={!canContinue("S10", answers)} onContinue={next}>
      <View style={{ gap: Spacing.md }}>
        {SymptomOptions.map((option) => (
          <ChoiceRow
            key={option.id}
            testID={`symptom-${option.id}`}
            label={option.label}
            selected={answers.symptoms.includes(option.id)}
            onPress={() => patch({ symptoms: toggleMember(answers.symptoms, option.id) })}
          />
        ))}
      </View>
    </StepScaffold>
  );
}
