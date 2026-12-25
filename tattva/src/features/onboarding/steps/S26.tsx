import { View } from "react-native";

import { PaywallCopy } from "../../../core/copy/PaywallCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Paywall step 2: the reminder promise. The reminder itself is scheduled when the trial starts. */
export function S26({ next }: StepProps) {
  return (
    <StepScaffold step="S26" onContinue={next}>
      <View style={{ alignItems: "center", gap: Spacing.lg, marginTop: Spacing.xl }}>
        <Txt style={{ fontSize: 72, lineHeight: 88 }}>🔔</Txt>
        <Txt color="textSecondary" center>
          {PaywallCopy.step2Subhead}
        </Txt>
      </View>
    </StepScaffold>
  );
}
