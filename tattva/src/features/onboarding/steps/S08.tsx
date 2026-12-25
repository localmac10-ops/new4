import { View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { ChoiceRow } from "../../../core/ui/Buttons.tsx";
import { ContrastChart } from "../components/Visuals.tsx";
import { canContinue } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Objection kill: answer, then see the systems-versus-willpower illustration. */
export function S08({ answers, patch, next }: StepProps) {
  return (
    <StepScaffold step="S08" continueDisabled={!canContinue("S08", answers)} onContinue={next}>
      <View style={{ gap: Spacing.md }}>
        <ChoiceRow
          testID="willpower-yes"
          label={OnboardingDetailCopy.s08Yes}
          selected={answers.triedWillpower === true}
          onPress={() => patch({ triedWillpower: true })}
        />
        <ChoiceRow
          testID="willpower-no"
          label={OnboardingDetailCopy.s08No}
          selected={answers.triedWillpower === false}
          onPress={() => patch({ triedWillpower: false })}
        />
        {answers.triedWillpower === null ? null : <ContrastChart />}
      </View>
    </StepScaffold>
  );
}
