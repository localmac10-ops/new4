import { useState } from "react";

import { useApp } from "../../shell/AppContext.tsx";
import { LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import type { ReclaimEvent } from "../../core/math/types.ts";
import { LinkButton } from "../../core/ui/Buttons.tsx";
import { ReclaimReceiptModal } from "./ReclaimReceiptModal.tsx";
import { UrgePanicModal } from "./UrgePanicModal.tsx";

/** The 60-second craving help for the paywall screens. It never needs a plan. */
export function UrgeHelpLink() {
  const { logReclaim, env } = useApp();
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReclaimEvent | null>(null);
  return (
    <>
      <LinkButton testID="urge-free" label={LedgerHomeCopy.urgeFreeCta} color="accentReclaimed" onPress={() => setOpen(true)} />
      <UrgePanicModal
        visible={open}
        onCancel={() => setOpen(false)}
        onComplete={() => {
          setOpen(false);
          void logReclaim("urge_beat", LedgerHomeCopy.urgeHabitTitle, 1).then(setReceipt).catch(() => undefined);
        }}
      />
      <ReclaimReceiptModal event={receipt} currencyCode={env.currencyCode} locale={env.locale} onClose={() => setReceipt(null)} />
    </>
  );
}
