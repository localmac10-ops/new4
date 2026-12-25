/**
 * Per-currency product assumptions. These are not exchange rates; they are
 * round local-feeling numbers so sliders, the reels-only focus value and the
 * per-swap credit clamp make sense outside USD. Product owner to confirm.
 */
export interface CurrencyDefaults {
  /** Value of one reclaimed focus hour for users with no vice spend. */
  readonly hourlyTimeValue: number;
  /** Stepper increment for the weekly-spend question. */
  readonly weeklySpendStep: number;
  readonly defaultWeeklySpend: number;
  /** Multiplier applied to the USD-denominated 0.50–25.00 per-swap clamp. */
  readonly creditClampScale: number;
}

const USD_LIKE: CurrencyDefaults = {
  hourlyTimeValue: 15,
  weeklySpendStep: 5,
  defaultWeeklySpend: 40,
  creditClampScale: 1,
};

const TABLE: Readonly<Record<string, CurrencyDefaults>> = {
  USD: USD_LIKE,
  EUR: USD_LIKE,
  GBP: USD_LIKE,
  CAD: USD_LIKE,
  AUD: USD_LIKE,
  INR: { hourlyTimeValue: 250, weeklySpendStep: 100, defaultWeeklySpend: 800, creditClampScale: 50 },
  BRL: { hourlyTimeValue: 30, weeklySpendStep: 10, defaultWeeklySpend: 100, creditClampScale: 5 },
  MXN: { hourlyTimeValue: 80, weeklySpendStep: 50, defaultWeeklySpend: 400, creditClampScale: 10 },
  JPY: { hourlyTimeValue: 1500, weeklySpendStep: 500, defaultWeeklySpend: 4000, creditClampScale: 100 },
  KRW: { hourlyTimeValue: 12000, weeklySpendStep: 5000, defaultWeeklySpend: 40000, creditClampScale: 1000 },
  CNY: { hourlyTimeValue: 40, weeklySpendStep: 20, defaultWeeklySpend: 200, creditClampScale: 5 },
  IDR: { hourlyTimeValue: 30000, weeklySpendStep: 25000, defaultWeeklySpend: 200000, creditClampScale: 10000 },
  TRY: { hourlyTimeValue: 150, weeklySpendStep: 100, defaultWeeklySpend: 800, creditClampScale: 20 },
  RUB: { hourlyTimeValue: 400, weeklySpendStep: 250, defaultWeeklySpend: 2000, creditClampScale: 50 },
};

export function currencyDefaults(currencyCode: string): CurrencyDefaults {
  return TABLE[currencyCode] ?? USD_LIKE;
}
