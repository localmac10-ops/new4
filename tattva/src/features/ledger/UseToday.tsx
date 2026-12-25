import { useApp } from "../../shell/AppContext.tsx";
import { ProductCopy, UseCopy } from "../../core/copy/LedgerCopy.ts";
import { calculateUnspentCash, usualDailyUses } from "../../core/math/LedgerCalculator.ts";
import { LinkButton, SecondaryButton } from "../../core/ui/Buttons.tsx";
import { Txt } from "../../core/ui/Txt.tsx";

/** Logs one use, and shows what the day saves if it stops here. Shared by the Ledger and the Taper tab. */
export function UseToday() {
  const { snapshot, clock, money, setTaperLog, removeTaperLog } = useApp();
  const { profile, taperLogs } = snapshot;
  if (profile === null || profile.nicotineProduct === null) return null;

  const dayKey = clock.todayKey;
  const used = taperLogs.find((l) => l.dayKey === dayKey)?.unitsUsed ?? 0;
  const unspent = calculateUnspentCash(profile, used);
  // Undoing the only use clears the day. Zero has to be the user's own answer tomorrow.
  const undo = () => void (used > 1 ? setTaperLog({ dayKey, unitsUsed: used - 1 }) : removeTaperLog(dayKey));

  return (
    <>
      <Txt variant="bodyBold" testID="use-count">
        {UseCopy.todayLine(used, usualDailyUses(profile))}
      </Txt>
      {unspent < 0 ? (
        <Txt color="accentBurned" testID="use-pace">
          {UseCopy.overLine(money(-unspent))}
        </Txt>
      ) : dayKey === clock.startDayKey ? (
        <Txt color="textSecondary" testID="use-pace">
          {UseCopy.firstDayLine}
        </Txt>
      ) : (
        <Txt color={unspent > 0 ? "accentReclaimed" : "textSecondary"} testID="use-pace">
          {unspent > 0 ? UseCopy.paceLine(money(unspent)) : UseCopy.usualReachedLine}
        </Txt>
      )}
      <SecondaryButton testID="use-log" label={ProductCopy[profile.nicotineProduct].logCta} onPress={() => void setTaperLog({ dayKey, unitsUsed: used + 1 })} />
      {used > 0 ? <LinkButton testID="use-undo" label={UseCopy.undoCta} onPress={undo} /> : null}
    </>
  );
}
