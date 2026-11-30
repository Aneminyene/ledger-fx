import { describe, it, expect } from 'vitest';
import {
  splitEquallyMinorUnits,
  calculateEqualSplits,
  validateCustomSplits,
  toMinorUnits,
  fromMinorUnits,
} from './money';
import {
  computeBalances,
  calculateSettlementPlan,
  convertToBaseCurrency,
} from './settlement';
import { Participant, Expense } from '../types/splitter';

describe('money utilities & edge cases', () => {
  it('converts between major and minor units correctly', () => {
    expect(toMinorUnits(10.5, 'USD')).toBe(1050);
    expect(fromMinorUnits(1050, 'USD')).toBe(10.5);
    expect(toMinorUnits(1500, 'JPY')).toBe(1500); // 0 decimals
  });

  it('splits 10.00 three ways with 0 cent drift', () => {
    // 1000 minor units split among 3 people
    const splits = splitEquallyMinorUnits(1000, 3);
    expect(splits).toEqual([334, 333, 333]);
    expect(splits.reduce((a, b) => a + b, 0)).toBe(1000);

    const calculated = calculateEqualSplits(10, 'USD', ['p1', 'p2', 'p3']);
    expect(calculated[0].amountInExpenseCurrency).toBe(3.34);
    expect(calculated[1].amountInExpenseCurrency).toBe(3.33);
    expect(calculated[2].amountInExpenseCurrency).toBe(3.33);
    const sum = calculated.reduce((s, c) => s + c.amountInExpenseCurrency, 0);
    expect(Number(sum.toFixed(2))).toBe(10.0);
  });

  it('validates custom splits correctly', () => {
    const valid = validateCustomSplits(100, 'USD', [
      { participantId: 'p1', amountInExpenseCurrency: 60 },
      { participantId: 'p2', amountInExpenseCurrency: 40 },
    ]);
    expect(valid.isValid).toBe(true);
    expect(valid.difference).toBe(0);

    const invalid = validateCustomSplits(100, 'USD', [
      { participantId: 'p1', amountInExpenseCurrency: 60 },
      { participantId: 'p2', amountInExpenseCurrency: 39.5 },
    ]);
    expect(invalid.isValid).toBe(false);
    expect(invalid.difference).toBe(0.5);
  });
});

describe('settlement logic & multi-currency conversion', () => {
  const participants: Participant[] = [
    { id: 'alice', name: 'Alice' },
    { id: 'bob', name: 'Bob' },
    { id: 'charlie', name: 'Charlie' },
  ];

  it('converts currencies using the provided exchange rate', () => {
    // 1 EUR = 1.08 USD
    const rates = { EUR: 1.08, USD: 1.0 };
    expect(convertToBaseCurrency(100, 'EUR', 'USD', rates)).toBe(108);
  });

  it('computes net balances for equal splits across currencies', () => {
    // Alice paid $90 in USD split equally between Alice, Bob, Charlie ($30 each)
    // Bob paid €30 in EUR (where 1 EUR = 1.1 USD => $33 USD) split equally ($11 each)
    const rates = { USD: 1.0, EUR: 1.1 };

    const expenses: Expense[] = [
      {
        id: 'e1',
        title: 'Dinner in NYC',
        amount: 90,
        currency: 'USD',
        paidById: 'alice',
        splitType: 'equal',
        splits: [
          { participantId: 'alice', amountInExpenseCurrency: 30 },
          { participantId: 'bob', amountInExpenseCurrency: 30 },
          { participantId: 'charlie', amountInExpenseCurrency: 30 },
        ],
        createdAt: new Date().toISOString(),
      },
      {
        id: 'e2',
        title: 'Drinks in Paris',
        amount: 30,
        currency: 'EUR',
        paidById: 'bob',
        splitType: 'equal',
        splits: [
          { participantId: 'alice', amountInExpenseCurrency: 10 },
          { participantId: 'bob', amountInExpenseCurrency: 10 },
          { participantId: 'charlie', amountInExpenseCurrency: 10 },
        ],
        createdAt: new Date().toISOString(),
      },
    ];

    const balances = computeBalances(participants, expenses, 'USD', rates);
    const alice = balances.find((b) => b.participantId === 'alice')!;
    const bob = balances.find((b) => b.participantId === 'bob')!;
    const charlie = balances.find((b) => b.participantId === 'charlie')!;

    // Alice paid $90, owes $30 (NY) + $11 (Paris) = $41 => Net: +$49
    expect(alice.totalPaidInBase).toBe(90);
    expect(alice.totalOwedInBase).toBe(41);
    expect(alice.netBalanceInBase).toBe(49);

    // Bob paid $33, owes $30 (NY) + $11 (Paris) = $41 => Net: -$8
    expect(bob.totalPaidInBase).toBe(33);
    expect(bob.totalOwedInBase).toBe(41);
    expect(bob.netBalanceInBase).toBe(-8);

    // Charlie paid $0, owes $30 + $11 = $41 => Net: -$41
    expect(charlie.totalPaidInBase).toBe(0);
    expect(charlie.totalOwedInBase).toBe(41);
    expect(charlie.netBalanceInBase).toBe(-41);

    // Check settlement plan
    const transfers = calculateSettlementPlan(balances, 'USD');
    expect(transfers.length).toBe(2);
    // Charlie owes 41 to Alice, Bob owes 8 to Alice
    expect(transfers).toContainEqual({
      fromParticipantId: 'charlie',
      toParticipantId: 'alice',
      amountInBaseCurrency: 41,
    });
    expect(transfers).toContainEqual({
      fromParticipantId: 'bob',
      toParticipantId: 'alice',
      amountInBaseCurrency: 8,
    });
  });
});
