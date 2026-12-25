import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";

import { useApp } from "../../shell/AppContext.tsx";
import { BrandCopy } from "../../core/copy/BrandCopy.ts";
import { PaywallCopy, type SelectedPlan } from "../../core/copy/PaywallCopy.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { PrimaryButton } from "../../core/ui/Buttons.tsx";
import { Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import type { PlacementKey } from "../../services/commerce/StorePricingPort.ts";
import { PaywallLegalRow, PlanPicker, planSku } from "./PlanPicker.tsx";

interface Gate {
  /**
   * True when the user is entitled. Otherwise records the placement, offers the
   * paywall for it and returns false, so callers write `if (!gate.allow(...)) return;`.
   */
  allow(placement: PlacementKey): boolean;
}

const GateContext = createContext<Gate | null>(null);

export function useGate(): Gate {
  const gate = useContext(GateContext);
  if (gate === null) throw new Error("useGate must be used inside PaywallGateProvider");
  return gate;
}

/** Hosts the in-app paywall sheet used after onboarding (lapsed users and feature gates). */
export function PaywallGateProvider({ children }: { readonly children: ReactNode }) {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<SelectedPlan>("annual");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { entitled, analytics, commerce, refreshEntitlement } = app;
  const allow = useCallback(
    (placement: PlacementKey) => {
      if (entitled) return true;
      analytics.track({ name: "gate_hit", placement });
      void commerce
        .presentRemotePaywall(placement)
        .catch(() => false)
        .then((presented) => {
          if (presented) void refreshEntitlement();
          else setOpen(true);
        });
      return false;
    },
    [entitled, analytics, commerce, refreshEntitlement],
  );
  const gate = useMemo(() => ({ allow }), [allow]);

  const run = async (work: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await work();
      if (result === null) setOpen(false);
      else setMessage(result);
    } catch {
      setMessage(PaywallCopy.purchaseFailed);
    } finally {
      setBusy(false);
    }
  };

  const buy = () =>
    void run(async () => {
      const outcome = await app.purchase(planSku(plan));
      switch (outcome.type) {
        case "purchased":
          return null;
        case "pending":
          return PaywallCopy.purchasePending;
        case "failed":
          return PaywallCopy.purchaseFailed;
        case "unavailable":
          return PaywallCopy.purchaseUnavailable;
        case "cancelled":
          return "";
      }
    });

  const restore = () =>
    void run(async () => ((await app.restorePurchases()) ? null : PaywallCopy.restoreNothingFound));

  return (
    <GateContext.Provider value={gate}>
      {children}
      <Sheet visible={open} onRequestClose={() => setOpen(false)} testID="paywall-gate">
        <View style={{ gap: Spacing.md }}>
          <Txt variant="title">{PaywallCopy.gateTitle}</Txt>
          <PlanPicker catalog={app.catalog} selected={plan} onSelect={setPlan} />
          {message === null || message === "" ? null : <Txt color="accentTattva">{message}</Txt>}
          <PrimaryButton testID="gate-buy" label={PaywallCopy.step3CtaForPlan(plan)} disabled={busy} onPress={buy} />
          <PaywallLegalRow onRestore={restore} />
          <Txt variant="caption" color="textMuted">
            {BrandCopy.subscriptionDisclosure}
          </Txt>
        </View>
      </Sheet>
    </GateContext.Provider>
  );
}
