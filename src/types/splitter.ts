export type CurrencyCode = string; // e.g., "USD", "EUR", "GBP", "NGN", "JPY", "CAD", "AUD", "CHF"

export interface Participant {
  id: string;
  name: string;
  color?: string; // Subtle avatar color or identifier
}

export type SplitType = "equal" | "custom";

export interface ExpenseSplit {
  participantId: string;
  amountInExpenseCurrency: number; // Stored in major unit (with minor unit precision handled during calculations)
}

export interface Expense {
  id: string;
  title: string;
  amount: number; // in `currency`
  currency: CurrencyCode;
  paidById: string;
  splitType: SplitType;
  splits: ExpenseSplit[];
  createdAt: string; // ISO timestamp
  category?: string; // Optional metadata like "Food", "Transit", "Accommodation"
}

export interface ExchangeRateMap {
  baseCurrency: CurrencyCode;
  rates: Record<CurrencyCode, number>; // 1 unit of `code` = `rates[code]` units of `baseCurrency`
  source: "live" | "fallback" | "manual";
  updatedAt: string;
}

export interface SettlementTransfer {
  fromParticipantId: string;
  toParticipantId: string;
  amountInBaseCurrency: number;
}

export interface ParticipantBalance {
  participantId: string;
  totalPaidInBase: number;
  totalOwedInBase: number;
  netBalanceInBase: number; // positive = owed to you, negative = you owe
}

export interface SplitterSession {
  id: string;
  name: string;
  baseCurrency: CurrencyCode;
  participants: Participant[];
  expenses: Expense[];
  exchangeRates: ExchangeRateMap;
}

export const SUPPORTED_CURRENCIES: { code: CurrencyCode; symbol: string; name: string; decimals: number }[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', decimals: 2 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', decimals: 2 },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', decimals: 2 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimals: 0 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', decimals: 2 },
];
