import { View } from "react-native";

import { AttributionOptions } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { canContinue } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

export function S04({ answers, patch, next, analytics }: StepProps) {
  return (
    <StepScaffold
      step="S04"
      continueDisabled={!canContinue("S04", answers)}
      onContinue={() => {
        if (answers.attribution !== null) analytics.track({ name: "onboarding_attribution", source: answers.attribution });
        next();
      }}
    >
      <View style={{ gap: Spacing.md }}>
        {AttributionOptions.map((option) => (
          <ChoiceRow
            key={option.id}
            testID={`attribution-${option.id}`}
            label={option.label}
            selected={answers.attribution === option.id}
            onPress={() => patch({ attribution: option.id })}
          />
        ))}
      </View>
    </StepScaffold>
  );
}
