import { useState } from "react";
import { View } from "react-native";

import { BrandCopy } from "../../../core/copy/BrandCopy.ts";
import { PaywallCopy, type SelectedPlan } from "../../../core/copy/PaywallCopy.ts";
import { Spacing } from "../../../core/tokens/Spacing.ts";
import { PrimaryButton } from "../../../core/ui/Buttons.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { PaywallLegalRow, PlanPicker, planSku } from "../../paywall/PlanPicker.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/**
 * Paywall step 3: annual (with trial) pre-selected, monthly and lifetime.
 * Choosing a plan rewrites the headline and button. Closing leads to the exit offer.
 */
export function S27({ paywall, analytics }: StepProps) {
  const [plan, setPlan] = useState<SelectedPlan>("annual");
  return (
    <StepScaffold
      step="S27"
      headline={PaywallCopy.step3HeadlineForPlan(plan)}
      footer={
        <PrimaryButton
          testID="paywall-buy"
          label={PaywallCopy.step3CtaForPlan(plan)}
          disabled={paywall.busy}
          onPress={() => paywall.buy(planSku(plan))}
        />
      }
      secondary={<PaywallLegalRow onRestore={paywall.restore} />}
    >
      <View style={{ gap: Spacing.md }}>
        <PlanPicker
          catalog={paywall.catalog}
          selected={plan}
          onSelect={(next) => {
            setPlan(next);
            analytics.track({ name: "paywall_plan_selected", plan: next });
          }}
        />
        {paywall.message === null ? null : (
          <Txt color="accentTattva" testID="paywall-message">
            {paywall.message}
          </Txt>
        )}
        <Txt variant="caption" color="textMuted">
          {BrandCopy.subscriptionDisclosure}
        </Txt>
      </View>
    </StepScaffold>
  );
}
