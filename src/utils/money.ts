import { CurrencyCode, SUPPORTED_CURRENCIES } from '../types/splitter';

export function getCurrencyMeta(code: CurrencyCode) {
  return SUPPORTED_CURRENCIES.find((c) => c.code === code) || {
    code,
    symbol: code,
    name: code,
    decimals: 2,
  };
}

/**
 * Converts a decimal amount to integer minor units (e.g. 10.50 USD -> 1050 cents, 1000 JPY -> 1000)
 */
export function toMinorUnits(amount: number, currency: CurrencyCode): number {
  const meta = getCurrencyMeta(currency);
  const factor = Math.pow(10, meta.decimals);
  return Math.round(amount * factor);
}

/**
 * Converts integer minor units back to decimal major units
 */
export function fromMinorUnits(minorUnits: number, currency: CurrencyCode): number {
  const meta = getCurrencyMeta(currency);
  const factor = Math.pow(10, meta.decimals);
  return minorUnits / factor;
}

/**
 * Formats a currency amount using Intl.NumberFormat with tabular support
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  includeCode = false
): string {
  const meta = getCurrencyMeta(currency);
  try {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    }).format(amount);

    return includeCode ? `${formatted} ${currency}` : formatted;
  } catch {
    // Fallback if browser doesn't recognize custom currency code
    const fixed = amount.toFixed(meta.decimals);
    return includeCode ? `${meta.symbol}${fixed} ${currency}` : `${meta.symbol}${fixed}`;
  }
}

/**
 * Split an integer amount in minor units equally among N participants,
 * deterministically distributing remaining pennies/kobos to avoid rounding discrepancies.
 */
export function splitEquallyMinorUnits(
  totalMinorUnits: number,
  participantCount: number
): number[] {
  if (participantCount <= 0) return [];
  const baseShare = Math.floor(totalMinorUnits / participantCount);
  const remainder = totalMinorUnits % participantCount;

  const shares: number[] = new Array(participantCount).fill(baseShare);
  // Allocate remainder cents to the first `remainder` participants
  for (let i = 0; i < remainder; i++) {
    shares[i] += 1;
  }

  return shares;
}

/**
 * Given a total amount in expense currency and a list of participant IDs,
 * returns split amounts in major units with 0 drift.
 */
export function calculateEqualSplits(
  totalAmount: number,
  currency: CurrencyCode,
  participantIds: string[]
): { participantId: string; amountInExpenseCurrency: number }[] {
  if (participantIds.length === 0) return [];
  const totalMinor = toMinorUnits(totalAmount, currency);
  const minorSplits = splitEquallyMinorUnits(totalMinor, participantIds.length);

  return participantIds.map((id, index) => ({
    participantId: id,
    amountInExpenseCurrency: fromMinorUnits(minorSplits[index], currency),
  }));
}

/**
 * Validates whether custom splits sum to totalAmount within minor-unit tolerance (0 discrepancy).
 */
export function validateCustomSplits(
  totalAmount: number,
  currency: CurrencyCode,
  splits: { participantId: string; amountInExpenseCurrency: number }[]
): { isValid: boolean; difference: number } {
  const totalMinor = toMinorUnits(totalAmount, currency);
  const splitsSumMinor = splits.reduce((sum, s) => {
    return sum + toMinorUnits(s.amountInExpenseCurrency || 0, currency);
  }, 0);

  const differenceMinor = totalMinor - splitsSumMinor;
  return {
    isValid: differenceMinor === 0,
    difference: fromMinorUnits(differenceMinor, currency),
  };
}
