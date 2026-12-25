import { StyleSheet, View } from "react-native";

import { PaywallCopy } from "../../../core/copy/PaywallCopy.ts";
import { calculateAnnualCashBurn } from "../../../core/math/LedgerCalculator.ts";
import { Colors } from "../../../core/tokens/Colors.ts";
import { Radii, Spacing } from "../../../core/tokens/Spacing.ts";
import { Txt } from "../../../core/ui/Txt.tsx";
import { BurnedVsSavedCard } from "../../ledger/BurnedVsSavedCard.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Paywall step 1: the user's own Ledger card and the no-payment-now pill. */
export function S25({ profile, money, firstEvent, next }: StepProps) {
  return (
    <StepScaffold step="S25" onContinue={next}>
      <BurnedVsSavedCard
        burnedValue={money(calculateAnnualCashBurn(profile))}
        savedValue={money(firstEvent?.cashSaved ?? 0)}
        {...(profile.firstName === "" ? {} : { stamp: profile.firstName })}
      />
      <View style={styles.pill}>
        <Txt variant="bodyBold" color="accentReclaimed">
          ✓ {PaywallCopy.step1TrustPill}
        </Txt>
      </View>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "center",
    borderRadius: Radii.pill,
    backgroundColor: Colors.accentReclaimedMuted,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
  },
});
