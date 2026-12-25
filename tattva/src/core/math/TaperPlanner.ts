import type { TaperPlan, TaperWeek } from "./types.ts";

export function generateTaperPlan(
  baselineDailyUnits: number,
  targetQuitWeeks: 4 | 8 | 12,
): TaperPlan {
  const safeBaseline = Math.max(0, Math.round(baselineDailyUnits));
  const weeks: TaperWeek[] = [];

  for (let w = 1; w <= targetQuitWeeks; w += 1) {
    const allowance =
      w === targetQuitWeeks
        ? 0
        : Math.max(0, Math.round(safeBaseline * (1 - w / targetQuitWeeks)));
    weeks.push({
      weekNumber: w,
      dailyAllowance: allowance,
      avoidedUnitsPerDay: Math.max(0, safeBaseline - allowance),
    });
  }

  return {
    baselineDailyUnits: safeBaseline,
    targetQuitWeeks,
    weeks,
  };
}

export function calculateAvoidedUnitsSavings(
  baselineDailyUnits: number,
  actualUnitsUsed: number,
  costPerUnit: number,
): number {
  const avoided = Math.max(0, baselineDailyUnits - Math.max(0, actualUnitsUsed));
  return Math.round(avoided * Math.max(0, costPerUnit) * 100) / 100;
}
