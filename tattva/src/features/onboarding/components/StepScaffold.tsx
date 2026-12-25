import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { OnboardingCopy, type OnboardingStepId } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { PrimaryButton } from "../../../core/ui/Buttons.tsx";
import { Entrance } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";

interface StepScaffoldProps {
  readonly step: OnboardingStepId;
  readonly onContinue?: () => void;
  readonly continueDisabled?: boolean;
  /** Replaces the headline from the registry (S27 mutates it per plan). */
  readonly headline?: string;
  /** Replaces the subhead from the registry (S09 has no scroll estimate for nicotine-only users). */
  readonly subhead?: string;
  /** Replaces the default primary button. */
  readonly footer?: ReactNode;
  /** Rendered under the primary button. */
  readonly secondary?: ReactNode;
  readonly children?: ReactNode;
}

/** Shared frame: registry headline and subhead, scrolling body, pinned call to action. */
export function StepScaffold({ step, onContinue, continueDisabled = false, headline, subhead, footer, secondary, children }: StepScaffoldProps) {
  const copy = OnboardingCopy[step];
  return (
    <View style={styles.root} testID={`step-${step}`}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Entrance style={styles.stack}>
          <Txt variant="headline">{headline ?? copy.headline}</Txt>
          <Txt color="textSecondary">{subhead ?? copy.subhead}</Txt>
          {children}
        </Entrance>
      </ScrollView>
      <View style={styles.footer}>
        {footer ?? (
          <PrimaryButton
            testID="step-continue"
            label={copy.cta}
            disabled={continueDisabled}
            onPress={onContinue ?? (() => undefined)}
          />
        )}
        {secondary}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { paddingHorizontal: Spacing.xxl, paddingTop: Spacing.lg, paddingBottom: Spacing.xxl },
  stack: { gap: Spacing.lg },
  footer: { paddingHorizontal: Spacing.xxl, paddingTop: Spacing.md, paddingBottom: Spacing.lg, gap: Spacing.sm },
});
