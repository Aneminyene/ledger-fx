import {
  CurrencyCode,
  Expense,
  Participant,
  ParticipantBalance,
  SettlementTransfer,
} from '../types/splitter';
import { toMinorUnits, fromMinorUnits } from './money';

/**
 * Converts an amount from source currency to base currency using the rate map.
 * Rate definition from MVP doc: 1 unit of `source` = `rates[source]` units of `baseCurrency`.
 */
export function convertToBaseCurrency(
  amount: number,
  fromCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number>
): number {
  if (fromCurrency === baseCurrency) return amount;
  const rate = rates[fromCurrency];
  if (!rate || rate <= 0) {
    // If rate is missing or invalid, assume 1:1 fallback
    return amount;
  }
  return amount * rate;
}

/**
 * Computes net balances for all participants in the session's base currency.
 * Positive balance = owed to you (you paid more than you consumed)
 * Negative balance = you owe (you consumed more than you paid)
 */
export function computeBalances(
  participants: Participant[],
  expenses: Expense[],
  baseCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number>
): ParticipantBalance[] {
  // Map of participantId -> { totalPaidMinor, totalOwedMinor } in baseCurrency
  const balancesMap: Record<
    string,
    { totalPaidMinor: number; totalOwedMinor: number }
  > = {};

  participants.forEach((p) => {
    balancesMap[p.id] = { totalPaidMinor: 0, totalOwedMinor: 0 };
  });

  for (const exp of expenses) {
    // 1. Credit the payer with total expense in base currency
    const totalExpInBase = convertToBaseCurrency(
      exp.amount,
      exp.currency,
      baseCurrency,
      rates
    );
    const totalExpInBaseMinor = toMinorUnits(totalExpInBase, baseCurrency);

    if (balancesMap[exp.paidById]) {
      balancesMap[exp.paidById].totalPaidMinor += totalExpInBaseMinor;
    }

    // 2. Debit each split participant for their share in base currency
    // To ensure exact integer math and no drift across participants:
    for (const split of exp.splits) {
      const splitInBase = convertToBaseCurrency(
        split.amountInExpenseCurrency,
        exp.currency,
        baseCurrency,
        rates
      );
      const splitInBaseMinor = toMinorUnits(splitInBase, baseCurrency);

      if (balancesMap[split.participantId]) {
        balancesMap[split.participantId].totalOwedMinor += splitInBaseMinor;
      }
    }
  }

  return participants.map((p) => {
    const data = balancesMap[p.id] || { totalPaidMinor: 0, totalOwedMinor: 0 };
    const netMinor = data.totalPaidMinor - data.totalOwedMinor;

    return {
      participantId: p.id,
      totalPaidInBase: fromMinorUnits(data.totalPaidMinor, baseCurrency),
      totalOwedInBase: fromMinorUnits(data.totalOwedMinor, baseCurrency),
      netBalanceInBase: fromMinorUnits(netMinor, baseCurrency),
    };
  });
}

/**
 * Greedily generates minimal settlement transfers (debt simplification)
 * so that creditors are paid by debtors with the fewest transactions.
 */
export function calculateSettlementPlan(
  balances: ParticipantBalance[],
  baseCurrency: CurrencyCode
): SettlementTransfer[] {
  // Convert net balances to integer minor units
  const debtors: { id: string; amountMinor: number }[] = [];
  const creditors: { id: string; amountMinor: number }[] = [];

  balances.forEach((b) => {
    const netMinor = toMinorUnits(b.netBalanceInBase, baseCurrency);
    if (netMinor < 0) {
      debtors.push({ id: b.participantId, amountMinor: Math.abs(netMinor) });
    } else if (netMinor > 0) {
      creditors.push({ id: b.participantId, amountMinor: netMinor });
    }
  });

  // Sort descending by amount for efficient matching
  debtors.sort((a, b) => b.amountMinor - a.amountMinor);
  creditors.sort((a, b) => b.amountMinor - a.amountMinor);

  const transfers: SettlementTransfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const transferMinor = Math.min(debtor.amountMinor, creditor.amountMinor);

    if (transferMinor > 0) {
      transfers.push({
        fromParticipantId: debtor.id,
        toParticipantId: creditor.id,
        amountInBaseCurrency: fromMinorUnits(transferMinor, baseCurrency),
      });

      debtor.amountMinor -= transferMinor;
      creditor.amountMinor -= transferMinor;
    }

    if (debtor.amountMinor === 0) debtorIndex++;
    if (creditor.amountMinor === 0) creditorIndex++;
  }

  return transfers;
}
