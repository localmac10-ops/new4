import { StyleSheet, TextInput, View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { Typography } from "../../../core/tokens/Typography.ts";
import { Stepper } from "../../../core/ui/Controls.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { canContinue, MAX_AGE, MIN_AGE } from "../OnboardingStep.ts";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Age (for the remaining-years math, which only scrolling hours feed) and an optional first name. Both stay on the device. */
export function S09({ answers, patch, next }: StepProps) {
  return (
    <StepScaffold
      step="S09"
      continueDisabled={!canContinue("S09", answers)}
      onContinue={next}
      {...(answers.forkType === "nicotine" ? { subhead: OnboardingDetailCopy.s09NicotineSubhead } : {})}
    >
      <View style={styles.stack}>
        <Stepper
          testID="s09-age"
          value={answers.age}
          step={1}
          min={MIN_AGE}
          max={MAX_AGE}
          onChange={(age) => patch({ age })}
          formatValue={OnboardingDetailCopy.s09AgeValue}
        />
        <TextInput
          testID="s09-name"
          value={answers.firstName}
          onChangeText={(firstName) => patch({ firstName })}
          placeholder={OnboardingDetailCopy.s09FirstNameLabel}
          placeholderTextColor={Colors.textMuted}
          maxLength={24}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          style={styles.input}
        />
        <Txt variant="caption" color="textSecondary">
          {OnboardingDetailCopy.s09FirstNameNote}
        </Txt>
      </View>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.lg, marginTop: Spacing.lg },
  input: {
    ...Typography.body,
    color: Colors.textPrimary,
    minHeight: 52,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.bgElevated,
    paddingHorizontal: Spacing.lg,
  },
});
