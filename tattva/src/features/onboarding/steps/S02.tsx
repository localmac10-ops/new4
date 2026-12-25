import { OnboardingDetailCopy } from "../../../core/copy/OnboardingCopy.ts";
import { calculateAnnualCashBurn } from "../../../core/math/LedgerCalculator.ts";
import { BurnedVsSavedCard } from "../../ledger/BurnedVsSavedCard.tsx";
import { StepScaffold } from "../components/StepScaffold.tsx";
import type { StepProps } from "../StepProps.ts";

/** Endowment artifact: the user's own Ledger card, stamped Day 0. It comes back on the paywall. */
export function S02({ profile, money, next }: StepProps) {
  return (
    <StepScaffold step="S02" onContinue={next}>
      <BurnedVsSavedCard
        burnedValue={money(calculateAnnualCashBurn(profile))}
        savedValue={money(0)}
        footer={OnboardingDetailCopy.s02Stamp(money(0))}
      />
    </StepScaffold>
  );
}
