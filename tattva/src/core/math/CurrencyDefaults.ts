/**
 * Per-currency product assumptions. These are not exchange rates; they are
 * round local-feeling numbers so sliders and the reels-only focus value make
 * sense outside USD. Product owner to confirm.
 */
export interface CurrencyDefaults {
  /** Value of one reclaimed focus hour for users with no vice spend. */
  readonly hourlyTimeValue: number;
  /** Stepper increment for the weekly-spend question. */
  readonly weeklySpendStep: number;
  readonly defaultWeeklySpend: number;
}

const USD_LIKE: CurrencyDefaults = {
  hourlyTimeValue: 15,
  weeklySpendStep: 5,
  defaultWeeklySpend: 40,
};

const TABLE: Readonly<Record<string, CurrencyDefaults>> = {
  USD: USD_LIKE,
  EUR: USD_LIKE,
  GBP: USD_LIKE,
  CAD: USD_LIKE,
  AUD: USD_LIKE,
  INR: { hourlyTimeValue: 250, weeklySpendStep: 100, defaultWeeklySpend: 800 },
  BRL: { hourlyTimeValue: 30, weeklySpendStep: 10, defaultWeeklySpend: 100 },
  MXN: { hourlyTimeValue: 80, weeklySpendStep: 50, defaultWeeklySpend: 400 },
  JPY: { hourlyTimeValue: 1500, weeklySpendStep: 500, defaultWeeklySpend: 4000 },
  KRW: { hourlyTimeValue: 12000, weeklySpendStep: 5000, defaultWeeklySpend: 40000 },
  CNY: { hourlyTimeValue: 40, weeklySpendStep: 20, defaultWeeklySpend: 200 },
  IDR: { hourlyTimeValue: 30000, weeklySpendStep: 25000, defaultWeeklySpend: 200000 },
  TRY: { hourlyTimeValue: 150, weeklySpendStep: 100, defaultWeeklySpend: 800 },
  RUB: { hourlyTimeValue: 400, weeklySpendStep: 250, defaultWeeklySpend: 2000 },
};

export function currencyDefaults(currencyCode: string): CurrencyDefaults {
  return TABLE[currencyCode] ?? USD_LIKE;
}
