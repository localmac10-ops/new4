import { useEffect } from "react";
import { View } from "react-native";

import { LedgerCopy, LedgerHomeCopy } from "../../core/copy/LedgerCopy.ts";
import { buildReclaimReceiptCopy } from "../../core/math/LedgerCalculator.ts";
import type { ReclaimEvent } from "../../core/math/types.ts";
import { Spacing } from "../../core/tokens/Spacing.ts";
import { PrimaryButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { haptic } from "../../core/ui/haptics.ts";
import { Entrance, Sheet } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";

interface ReclaimReceiptModalProps {
  readonly event: ReclaimEvent | null;
  readonly currencyCode: string;
  readonly locale: string;
  readonly onClose: () => void;
  /** Omitted where sharing is not possible. */
  readonly onShare?: () => void;
}

/** The receipt every swap ends on: "+$X SAVED", the line it was saved against, and the minutes. */
export function ReclaimReceiptModal({ event, currencyCode, locale, onClose, onShare }: ReclaimReceiptModalProps) {
  useEffect(() => {
    if (event !== null) haptic.success();
  }, [event]);

  const copy = event === null ? null : buildReclaimReceiptCopy(event, currencyCode, locale);
  return (
    <Sheet visible={event !== null} onRequestClose={onClose} testID="reclaim-receipt">
      {event === null || copy === null ? null : (
        <View style={{ gap: Spacing.lg }}>
          <Entrance role="celebration" style={{ gap: Spacing.sm, alignItems: "center" }}>
            <Txt variant="caption" color="textSecondary">
              {event.habitTitle}
            </Txt>
            <Txt variant="heroMetric" color="accentReclaimed" testID="receipt-badge">
              {copy.badge}
            </Txt>
            <Txt center testID="receipt-contrast">
              {copy.contrastLine}
            </Txt>
            <Txt variant="receiptMono" color="accentTattva">
              {copy.minutesBadge}
            </Txt>
          </Entrance>
          {event.dailyCapHit ? (
            <Txt variant="caption" color="textSecondary" center>
              {LedgerCopy.dailyCapReachedNote}
            </Txt>
          ) : null}
          <PrimaryButton testID="receipt-done" label={LedgerHomeCopy.receiptDone} tone="accentReclaimed" onPress={onClose} />
          {onShare === undefined ? null : <SecondaryButton label={LedgerHomeCopy.receiptShare} onPress={onShare} />}
        </View>
      )}
    </Sheet>
  );
}
