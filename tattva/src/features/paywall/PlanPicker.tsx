import { Linking, StyleSheet, View } from "react-native";

import { LegalLinks } from "../../core/copy/AppCopy.ts";
import { PaywallCopy, type SelectedPlan } from "../../core/copy/PaywallCopy.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { ChoiceRow, LinkButton } from "../../core/ui/Buttons.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import type { ProductCatalog, SkuKey, StoreProduct } from "../../services/commerce/StorePricingPort.ts";

export const PLAN_ORDER: readonly SelectedPlan[] = ["annual", "monthly", "lifetime"];

export function planSku(plan: SelectedPlan): SkuKey {
  switch (plan) {
    case "annual":
      return "annualTrial";
    case "monthly":
      return "monthly";
    case "lifetime":
      return "lifetime";
  }
}

export function planProduct(plan: SelectedPlan, catalog: ProductCatalog): StoreProduct {
  return catalog[planSku(plan)];
}

interface PlanPickerProps {
  readonly catalog: ProductCatalog;
  readonly selected: SelectedPlan;
  readonly onSelect: (plan: SelectedPlan) => void;
}

/**
 * The three plans with the full billed amount as the primary price on every
 * row, followed by the auto-renewal terms for the selected plan.
 */
export function PlanPicker({ catalog, selected, onSelect }: PlanPickerProps) {
  const product = planProduct(selected, catalog);
  return (
    <View style={styles.stack}>
      {PLAN_ORDER.map((plan) => {
        const p = planProduct(plan, catalog);
        return (
          <ChoiceRow
            key={plan}
            testID={`plan-${plan}`}
            label={`${PaywallCopy.planTitle(plan)} · ${PaywallCopy.planPriceLine(plan, p.localizedPrice)}`}
            detail={PaywallCopy.planDetailLine(plan, p.trialDays)}
            selected={plan === selected}
            onPress={() => onSelect(plan)}
          />
        );
      })}
      <Txt variant="caption" color="textSecondary" testID="plan-terms">
        {PaywallCopy.autoRenewTerms(selected, product.localizedPrice, product.trialDays)}
      </Txt>
      {product.isFallbackPrice ? (
        <Txt variant="caption" color="textMuted">
          {PaywallCopy.referencePriceNote}
        </Txt>
      ) : null}
    </View>
  );
}

function openLink(url: string | undefined): void {
  if (url !== undefined && url !== "") void Linking.openURL(url).catch(() => undefined);
}

/** Restore, Privacy and Terms: required on every purchase surface. */
export function PaywallLegalRow({ onRestore }: { readonly onRestore: () => void }) {
  return (
    <View style={styles.legal}>
      <LinkButton testID="paywall-restore" label={PaywallCopy.restoreLabel} onPress={onRestore} />
      <LinkButton label={PaywallCopy.privacyLabel} onPress={() => openLink(LegalLinks.privacy)} />
      <LinkButton label={PaywallCopy.termsLabel} onPress={() => openLink(LegalLinks.terms)} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Spacing.md },
  legal: { flexDirection: "row", justifyContent: "space-around", flexWrap: "wrap", gap: Spacing.sm },
});
