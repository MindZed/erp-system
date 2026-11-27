export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "AED";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  label: string;
  defaultRateToInr: number;
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  INR: { code: "INR", symbol: "₹", locale: "en-IN", label: "INR (₹)", defaultRateToInr: 1 },
  USD: { code: "USD", symbol: "$", locale: "en-US", label: "USD ($)", defaultRateToInr: 84.5 },
  EUR: { code: "EUR", symbol: "€", locale: "de-DE", label: "EUR (€)", defaultRateToInr: 91.0 },
  GBP: { code: "GBP", symbol: "£", locale: "en-GB", label: "GBP (£)", defaultRateToInr: 107.0 },
  AED: { code: "AED", symbol: "د.إ", locale: "en-AE", label: "AED (د.إ)", defaultRateToInr: 23.0 },
};

export const CURRENCY_OPTIONS = Object.values(SUPPORTED_CURRENCIES).map((c) => ({
  value: c.code,
  label: c.label,
}));

export function getCurrencyMeta(currency?: string | null): CurrencyMeta {
  const code = (currency || "INR").toUpperCase() as CurrencyCode;
  return SUPPORTED_CURRENCIES[code] || SUPPORTED_CURRENCIES.INR;
}

export function getCurrencySymbol(currency?: string | null): string {
  return getCurrencyMeta(currency).symbol;
}

export function formatCurrency(
  amount: number | null | undefined,
  currency: string = "INR",
  maximumFractionDigits: number = 2
): string {
  const safeAmount = typeof amount === "number" && !Number.isNaN(amount) ? amount : 0;
  const meta = getCurrencyMeta(currency);
  const formatted = safeAmount.toLocaleString(meta.locale, {
    minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    maximumFractionDigits,
  });
  return `${meta.symbol}${formatted}`;
}

export function parseFxRates(fxRatesRaw?: string | null): Record<string, number> {
  const defaults: Record<string, number> = {
    INR: 1,
    USD: 84.5,
    EUR: 91.0,
    GBP: 107.0,
    AED: 23.0,
  };
  if (!fxRatesRaw) return defaults;
  try {
    const parsed = JSON.parse(fxRatesRaw);
    if (parsed && typeof parsed === "object") {
      return { ...defaults, ...parsed, INR: 1 };
    }
  } catch {
    // fallback to defaults
  }
  return defaults;
}

export function convertCurrencyToBase(
  amount: number,
  currency: string = "INR",
  fxRates?: Record<string, number>,
  customRate?: number
): { exchangeRateToBase: number; baseAmount: number } {
  const code = (currency || "INR").toUpperCase();
  if (code === "INR") {
    return { exchangeRateToBase: 1, baseAmount: Number(amount.toFixed(2)) };
  }
  const rates = fxRates || parseFxRates(null);
  const rate =
    customRate && customRate > 0
      ? customRate
      : rates[code] || getCurrencyMeta(code).defaultRateToInr;
  return {
    exchangeRateToBase: rate,
    baseAmount: Number((amount * rate).toFixed(2)),
  };
}
