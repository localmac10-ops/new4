import { StyleSheet, View } from "react-native";

import { OnboardingCopy } from "../../../core/copy/OnboardingCopy.ts";
import { PaywallCopy } from "../../../core/copy/PaywallCopy.ts";
import { calculateAnnualCashBurn } from "../../../core/math/LedgerCalculator.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { LinkButton, PrimaryButton, SecondaryButton } from "../../../core/ui/Buttons.tsx";
import { Txt } from "../../../core/ui/Txt.tsx";
import { PaywallLegalRow } from "../../paywall/PlanPicker.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Exit recovery, shown once when the plan picker is closed: 50% off the first year, or lifetime. */
export function S28({ profile, money, paywall, togglePaywallExit }: StepProps) {
  const offer = paywall.catalog.annualExit50;
  const regular = paywall.catalog.annualTrial;
  const lifetime = paywall.catalog.lifetime;
  return (
    <StepScaffold
      step="S28"
      headline={PaywallCopy.exitHeadline(money(calculateAnnualCashBurn(profile) / 12))}
      footer={
        <PrimaryButton
          testID="paywall-buy-exit"
          label={OnboardingCopy.S28.cta}
          disabled={paywall.busy}
          onPress={() => paywall.buy("annualExit50")}
        />
      }
      secondary={
        <View style={{ gap: Spacing.sm }}>
          <SecondaryButton
            testID="paywall-buy-lifetime"
            label={PaywallCopy.exitLifetimeCta(lifetime.localizedPrice)}
            disabled={paywall.busy}
            onPress={() => paywall.buy("lifetime")}
          />
          <LinkButton testID="paywall-exit-decline" label={PaywallCopy.exitDecline} onPress={togglePaywallExit} />
          <PaywallLegalRow onRestore={paywall.restore} />
        </View>
      }
    >
      <View style={styles.badge}>
        <Txt variant="bodyBold" color="textOnAccent">
          {PaywallCopy.exitOfferBadge}
        </Txt>
      </View>
      <Txt variant="title" color="accentReclaimed" testID="exit-price">
        {PaywallCopy.exitOfferPriceLine(offer.localizedPrice)}
      </Txt>
      <Txt variant="caption" color="textSecondary">
        {PaywallCopy.exitOfferTerms(offer.localizedPrice, regular.localizedPrice)}
      </Txt>
      {paywall.message === null ? null : <Txt color="accentTattva">{paywall.message}</Txt>}
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    backgroundColor: Colors.accentTattva,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
});
