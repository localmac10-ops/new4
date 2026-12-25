import { useState } from "react";

import { useApp } from "../../shell/AppContext.tsx";
import { ProductCopy, UseCopy } from "../../core/copy/LedgerCopy.ts";
import { MAX_DAILY_USES, usualDailyUses } from "../../core/math/LedgerCalculator.ts";
import type { BurnProfile } from "../../core/math/types.ts";
import { PrimaryButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Stepper } from "../../core/ui/Controls.tsx";
import { Card } from "../../core/ui/Surfaces.tsx";
import { Txt } from "../../core/ui/Txt.tsx";

interface UseCheckInCardProps {
  readonly profile: BurnProfile;
  /** Full past days without an answer. One answer covers all of them. */
  readonly days: readonly string[];
}

/** Asks about days with no logged use, so silence is never counted as savings. */
export function UseCheckInCard({ profile, days }: UseCheckInCardProps) {
  const app = useApp();
  // Starts at the usual amount: saving without thinking about it credits nothing.
  const [count, setCount] = useState(usualDailyUses(profile));

  const { plural } = ProductCopy[profile.nicotineProduct ?? "vapes"];
  const save = async (unitsUsed: number) => {
    for (const dayKey of days) await app.setTaperLog({ dayKey, unitsUsed });
  };

  return (
    <Card>
      <Txt variant="bodyBold" testID="checkin-question">
        {days.length === 1 ? UseCopy.checkInYesterday(plural) : UseCopy.checkInDays(plural, days.length)}
      </Txt>
      <Txt variant="caption" color="textSecondary">
        {UseCopy.checkInNote}
      </Txt>
      <Stepper testID="checkin-count" value={count} step={1} min={0} max={MAX_DAILY_USES} onChange={setCount} formatValue={(v) => `${v}`} />
      <PrimaryButton testID="checkin-save" label={UseCopy.checkInSave} onPress={() => void save(count)} />
      <SecondaryButton testID="checkin-none" label={UseCopy.checkInNone} onPress={() => void save(0)} />
    </Card>
  );
}
