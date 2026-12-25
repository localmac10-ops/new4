import { View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Card } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/**
 * Honest proof. The app has no store reviews before launch, so this shows
 * verifiable product facts instead of review cards. No ratings or user counts
 * are invented.
 */
export function S21({ next }: StepProps) {
  return (
    <StepScaffold step="S21" onContinue={next}>
      <View style={{ gap: Spacing.md }}>
        {OnboardingDetailCopy.s21Proof.map((line) => (
          <Card key={line}>
            <Txt variant="bodyBold">{line}</Txt>
          </Card>
        ))}
      </View>
    </StepScaffold>
  );
}
