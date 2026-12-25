import { View } from "react-native";

import { ForkOptions } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { canContinue } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Core fork: decides which later questions appear and how the burn is computed. */
export function S03({ answers, patch, next, analytics }: StepProps) {
  return (
    <StepScaffold
      step="S03"
      continueDisabled={!canContinue("S03", answers)}
      onContinue={() => {
        if (answers.forkType !== null) analytics.track({ name: "onboarding_fork_selected", fork: answers.forkType });
        next();
      }}
    >
      <View style={{ gap: Spacing.md }}>
        {ForkOptions.map((option) => (
          <ChoiceRow
            key={option.id}
            testID={`fork-${option.id}`}
            label={option.label}
            selected={answers.forkType === option.id}
            onPress={() => patch({ forkType: option.id })}
          />
        ))}
      </View>
    </StepScaffold>
  );
}
