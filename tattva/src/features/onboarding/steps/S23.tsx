import { View } from "react-native";

import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Card } from "../../../core/ui/Surfaces.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

export function S23({ next }: StepProps) {
  return (
    <StepScaffold step="S23" onContinue={next}>
      <View style={{ gap: Spacing.md }}>
        {OnboardingDetailCopy.s23Points.map((point) => (
          <Card key={point}>
            <Txt variant="bodyBold" color="accentReclaimed">
              ✓ <Txt variant="bodyBold">{point}</Txt>
            </Txt>
          </Card>
        ))}
      </View>
    </StepScaffold>
  );
}
