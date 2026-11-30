import { CurrencyCode, ExchangeRateMap } from '../types/splitter';

// Comprehensive default fallback rates relative to USD (1 unit of code = X USD)
// We calculate cross rates dynamically: 1 unit of From = (From_in_USD / To_in_USD) units of To
const USD_RATES_TABLE: Record<string, number> = {
  USD: 1.0,
  EUR: 1.08,
  GBP: 1.28,
  NGN: 0.00067, // ~1,490 NGN per USD
  CAD: 0.71,
  AUD: 0.65,
  CHF: 1.13,
  JPY: 0.0066, // ~152 JPY per USD
  INR: 0.012,
  SGD: 0.75,
};

export function getFallbackRatesForBase(baseCurrency: CurrencyCode): Record<CurrencyCode, number> {
  const baseInUsd = USD_RATES_TABLE[baseCurrency] || 1.0;
  const rates: Record<CurrencyCode, number> = {};

  for (const [curr, currInUsd] of Object.entries(USD_RATES_TABLE)) {
    // 1 unit of curr = (currInUsd / baseInUsd) units of baseCurrency
    rates[curr] = Number((currInUsd / baseInUsd).toFixed(6));
  }

  rates[baseCurrency] = 1.0;
  return rates;
}

/**
 * Fetches live FX rates using public, free, reliable API (e.g. open.er-api.com).
 * Returns live ExchangeRateMap or falls back cleanly on error/timeout.
 */
export async function fetchExchangeRates(
  baseCurrency: CurrencyCode
): Promise<ExchangeRateMap> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`https://open.er-api.com/v6/latest/${baseCurrency}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`API returned HTTP ${res.status}`);
    }

    const data = await res.json();
    if (data && data.rates) {
      // In open.er-api: 1 base = X target -> so 1 target = 1/X base
      const invertedRates: Record<CurrencyCode, number> = {};
      
      for (const [curr, targetRate] of Object.entries(data.rates as Record<string, number>)) {
        if (typeof targetRate === 'number' && targetRate > 0) {
          // 1 unit of curr = (1 / targetRate) units of baseCurrency
          invertedRates[curr] = Number((1 / targetRate).toFixed(6));
        }
      }
      invertedRates[baseCurrency] = 1.0;

      return {
        baseCurrency,
        rates: invertedRates,
        source: 'live',
        updatedAt: new Date().toISOString(),
      };
    }
    throw new Error('Malformed response');
  } catch (err) {
    console.warn('FX Rate lookup failed, using offline fallback rates:', err);
    return {
      baseCurrency,
      rates: getFallbackRatesForBase(baseCurrency),
      source: 'fallback',
      updatedAt: new Date().toISOString(),
    };
  }
}
