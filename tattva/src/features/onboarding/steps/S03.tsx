import { View } from "react-native";

import { ForkOptions, OnboardingDetailCopy, ProductOptions } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { canContinue } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Core fork: decides which later questions appear and how the burn is computed. Nicotine users also pick a product. */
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
        {answers.forkType === null || answers.forkType === "reels" ? null : (
          <>
            <Txt variant="bodyBold">{OnboardingDetailCopy.s03ProductQuestion}</Txt>
            {ProductOptions.map((option) => (
              <ChoiceRow
                key={option.id}
                testID={`product-${option.id}`}
                label={option.label}
                selected={answers.nicotineProduct === option.id}
                onPress={() => patch({ nicotineProduct: option.id })}
              />
            ))}
          </>
        )}
      </View>
    </StepScaffold>
  );
}
