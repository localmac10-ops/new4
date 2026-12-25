import { useEffect, useState } from "react";

import { useApp } from "../../shell/AppContext.tsx";
import { swapMsLeft } from "../../shell/AppLogic.ts";
import { LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import type { ReclaimEvent } from "../../core/math/types.ts";
import { LinkButton, PrimaryButton } from "../../core/ui/Buttons.tsx";
import { Card } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";
import type { RunningSwap } from "../../services/storage/StoreTypes.ts";

interface RunningSwapCardProps {
  readonly swap: RunningSwap;
  readonly onLogged: (event: ReclaimEvent) => void;
}

/** The one swap in progress. Shared by the Ledger and the Taper tab. */
export function RunningSwapCard({ swap, onLogged }: RunningSwapCardProps) {
  const { confirmSwap, cancelSwap } = useApp();
  const [now, setNow] = useState(() => Date.now());
  const secondsLeft = Math.ceil(swapMsLeft(swap, now) / 1000);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, []);

  const confirm = async () => {
    const event = await confirmSwap();
    if (event !== null) onLogged(event);
  };

  return (
    <Card>
      <Txt variant="caption" color="accentTattva">
        {LedgerHomeCopy.swapRunningHeader}
      </Txt>
      <Txt variant="title">{swap.habitTitle}</Txt>
      {secondsLeft > 0 ? (
        <>
          <Txt variant="heroMetric" testID="swap-time-left">
            {LedgerHomeCopy.swapTimeLeft(secondsLeft)}
          </Txt>
          <Txt variant="caption" color="textSecondary">
            {LedgerHomeCopy.swapRunningNote}
          </Txt>
        </>
      ) : (
        <>
          <Txt>{LedgerHomeCopy.swapTimeUp}</Txt>
          <PrimaryButton testID="swap-confirm" label={LedgerHomeCopy.swapConfirmCta} tone="accentReclaimed" onPress={() => void confirm()} />
        </>
      )}
      <LinkButton testID="swap-cancel" label={LedgerHomeCopy.swapCancel} onPress={() => void cancelSwap()} />
    </Card>
  );
}
