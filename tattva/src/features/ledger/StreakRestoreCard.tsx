import { useState } from "react";

import { LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { PaywallCopy } from "../../core/copy/PaywallCopy.ts";
import { PrimaryButton } from "../../core/ui/Buttons.tsx";
import { Card } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import { useApp } from "../../shell/AppContext.tsx";
import type { StreakRestoreOffer } from "../../shell/AppLogic.ts";

/** One-time offer to buy back yesterday. It disappears once the day is restored or the window passes. */
export function StreakRestoreCard({ offer }: { readonly offer: StreakRestoreOffer }) {
  const app = useApp();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const product = app.catalog.streakRestore;

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const outcome = await app.restoreStreak(offer.missedDay);
      if (outcome.type === "failed") setMessage(PaywallCopy.purchaseFailed);
      if (outcome.type === "unavailable") setMessage(PaywallCopy.purchaseUnavailable);
    } catch {
      setMessage(PaywallCopy.purchaseFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <Txt variant="bodyBold">{LedgerHomeCopy.streakBrokenTitle(offer.brokenStreak)}</Txt>
      <Txt variant="caption" color="textSecondary">
        {LedgerHomeCopy.streakBrokenBody}
      </Txt>
      {message === null ? null : <Txt color="accentTattva">{message}</Txt>}
      <PrimaryButton
        testID="streak-restore"
        label={LedgerHomeCopy.streakRestoreCta(product.localizedPrice)}
        disabled={busy}
        onPress={() => void buy()}
      />
      {product.isFallbackPrice ? (
        <Txt variant="caption" color="textMuted">
          {PaywallCopy.referencePriceNote}
        </Txt>
      ) : null}
    </Card>
  );
}
