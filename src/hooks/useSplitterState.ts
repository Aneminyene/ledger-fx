import { useState, useEffect, useCallback } from 'react';
import {
  SplitterSession,
  Participant,
  Expense,
  CurrencyCode,
} from '../types/splitter';
import { fetchExchangeRates, getFallbackRatesForBase } from '../services/fxRates';
import { calculateEqualSplits } from '../utils/money';

const STORAGE_KEY = 'swiss_ledger_splitter_session_v1';

const INITIAL_PARTICIPANTS: Participant[] = [
  { id: 'p1', name: 'Alex' },
  { id: 'p2', name: 'Elena' },
  { id: 'p3', name: 'Marcus' },
];

const INITIAL_BASE_CURRENCY: CurrencyCode = 'USD';

const DEFAULT_SESSION: SplitterSession = {
  id: 'session-default',
  name: 'Alpine Trip 2026',
  baseCurrency: INITIAL_BASE_CURRENCY,
  participants: INITIAL_PARTICIPANTS,
  expenses: [
    {
      id: 'exp-1',
      title: 'Chalets & Lodging',
      amount: 450,
      currency: 'EUR',
      paidById: 'p1',
      splitType: 'equal',
      splits: calculateEqualSplits(450, 'EUR', ['p1', 'p2', 'p3']),
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      category: 'Lodging',
    },
    {
      id: 'exp-2',
      title: 'Ski Pass & Lift Tickets',
      amount: 270,
      currency: 'CHF',
      paidById: 'p2',
      splitType: 'equal',
      splits: calculateEqualSplits(270, 'CHF', ['p1', 'p2', 'p3']),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      category: 'Activities',
    },
    {
      id: 'exp-3',
      title: 'Group Dinner & Drinks',
      amount: 180,
      currency: 'USD',
      paidById: 'p3',
      splitType: 'equal',
      splits: calculateEqualSplits(180, 'USD', ['p1', 'p2', 'p3']),
      createdAt: new Date().toISOString(),
      category: 'Food',
    },
  ],
  exchangeRates: {
    baseCurrency: INITIAL_BASE_CURRENCY,
    rates: getFallbackRatesForBase(INITIAL_BASE_CURRENCY),
    source: 'fallback',
    updatedAt: new Date().toISOString(),
  },
};

export function useSplitterState() {
  const [session, setSession] = useState<SplitterSession>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.participants && parsed.expenses && parsed.exchangeRates) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error reading localStorage session:', e);
    }
    return DEFAULT_SESSION;
  });

  const [isLoadingRates, setIsLoadingRates] = useState(false);
  const [rateError, setRateError] = useState<string | null>(null);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch (e) {
      console.error('Failed to persist session to localStorage', e);
    }
  }, [session]);

  // Fetch or refresh rates whenever baseCurrency changes or on manual trigger
  const refreshRates = useCallback(async (base: CurrencyCode) => {
    setIsLoadingRates(true);
    setRateError(null);
    try {
      const rateMap = await fetchExchangeRates(base);
      setSession((prev) => ({
        ...prev,
        baseCurrency: base,
        exchangeRates: rateMap,
      }));
    } catch {
      setRateError('Could not fetch live rates. Using local fallback.');
      setSession((prev) => ({
        ...prev,
        baseCurrency: base,
        exchangeRates: {
          baseCurrency: base,
          rates: getFallbackRatesForBase(base),
          source: 'fallback',
          updatedAt: new Date().toISOString(),
        },
      }));
    } finally {
      setIsLoadingRates(false);
    }
  }, []);

  // Update session base currency
  const setBaseCurrency = (newBase: CurrencyCode) => {
    if (newBase === session.baseCurrency) return;
    refreshRates(newBase);
  };

  // Manual rate override
  const updateRate = (currency: CurrencyCode, rate: number) => {
    if (rate <= 0) return;
    setSession((prev) => ({
      ...prev,
      exchangeRates: {
        ...prev.exchangeRates,
        rates: {
          ...prev.exchangeRates.rates,
          [currency]: rate,
        },
        source: 'manual',
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  // Add participant
  const addParticipant = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newParticipant: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: trimmed,
    };
    setSession((prev) => ({
      ...prev,
      participants: [...prev.participants, newParticipant],
    }));
  };

  // Remove participant (with safety check)
  const removeParticipant = (id: string): { success: boolean; error?: string } => {
    if (session.participants.length <= 2) {
      return { success: false, error: 'A session must have at least 2 participants.' };
    }
    // Check if participant is referenced by any expense
    const hasExpenses = session.expenses.some(
      (e) => e.paidById === id || e.splits.some((s) => s.participantId === id)
    );
    if (hasExpenses) {
      return {
        success: false,
        error: 'Cannot remove participant who is already part of an expense.',
      };
    }
    setSession((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== id),
    }));
    return { success: true };
  };

  // Add or edit expense
  const saveExpense = (expense: Expense) => {
    setSession((prev) => {
      const exists = prev.expenses.some((e) => e.id === expense.id);
      return {
        ...prev,
        expenses: exists
          ? prev.expenses.map((e) => (e.id === expense.id ? expense : e))
          : [expense, ...prev.expenses],
      };
    });
  };

  // Delete expense
  const deleteExpense = (id: string) => {
    setSession((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  // Reset session
  const resetSession = () => {
    const fresh = {
      ...DEFAULT_SESSION,
      id: `session-${Date.now()}`,
      expenses: [],
    };
    setSession(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {}
  };

  // Load sample demo data
  const loadDemoData = () => {
    setSession(DEFAULT_SESSION);
  };

  return {
    session,
    isLoadingRates,
    rateError,
    setBaseCurrency,
    updateRate,
    addParticipant,
    removeParticipant,
    saveExpense,
    deleteExpense,
    resetSession,
    loadDemoData,
    refreshRates: () => refreshRates(session.baseCurrency),
  };
}
