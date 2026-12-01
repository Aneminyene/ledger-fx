import React, { useState, useEffect } from 'react';
import {
  CurrencyCode,
  Expense,
  Participant,
  SplitType,
  SUPPORTED_CURRENCIES,
} from '../types/splitter';
import {
  calculateEqualSplits,
  validateCustomSplits,
  getCurrencyMeta,
} from '../utils/money';
import { PlusCircle, Check, AlertCircle, X, Split } from 'lucide-react';

interface ExpenseFormProps {
  participants: Participant[];
  baseCurrency: CurrencyCode;
  editingExpense: Expense | null;
  onSaveExpense: (expense: Expense) => void;
  onCancelEdit: () => void;
}

export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  participants,
  baseCurrency,
  editingExpense,
  onSaveExpense,
  onCancelEdit,
}) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(baseCurrency);
  const [paidById, setPaidById] = useState(participants[0]?.id || '');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [category, setCategory] = useState('General');

  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    participants.map((p) => p.id)
  );
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(editingExpense.amount.toString());
      setCurrency(editingExpense.currency);
      setPaidById(editingExpense.paidById);
      setSplitType(editingExpense.splitType);
      setCategory(editingExpense.category || 'General');

      const involved = editingExpense.splits.map((s) => s.participantId);
      setSelectedParticipants(involved);

      if (editingExpense.splitType === 'custom') {
        const splitsMap: Record<string, string> = {};
        editingExpense.splits.forEach((s) => {
          splitsMap[s.participantId] = s.amountInExpenseCurrency.toString();
        });
        setCustomSplits(splitsMap);
      }
    } else {
      resetForm();
    }
  }, [editingExpense, participants]);

  useEffect(() => {
    if (participants.length > 0 && !participants.some((p) => p.id === paidById)) {
      setPaidById(participants[0].id);
    }
    if (!editingExpense && selectedParticipants.length === 0) {
      setSelectedParticipants(participants.map((p) => p.id));
    }
  }, [participants]);

  const resetForm = () => {
    setTitle('');
    setAmount('');
    setCurrency(baseCurrency);
    if (participants.length > 0) {
      setPaidById(participants[0].id);
      setSelectedParticipants(participants.map((p) => p.id));
    }
    setSplitType('equal');
    setCategory('General');
    setCustomSplits({});
    setValidationError(null);
  };

  const toggleParticipant = (id: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(id) ? prev.filter((pId) => pId !== id) : [...prev, id]
    );
  };

  const handleCustomSplitChange = (id: string, val: string) => {
    setCustomSplits((prev) => ({
      ...prev,
      [id]: val,
    }));
  };

  const handleSplitEvenlyIntoCustom = () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0 || selectedParticipants.length === 0) return;
    const equalSplits = calculateEqualSplits(numAmount, currency, selectedParticipants);
    const newCustomMap: Record<string, string> = {};
    equalSplits.forEach((s) => {
      newCustomMap[s.participantId] = s.amountInExpenseCurrency.toString();
    });
    setCustomSplits(newCustomMap);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setValidationError('Please enter a valid expense amount greater than zero.');
      return;
    }

    if (!title.trim()) {
      setValidationError('Please enter a description or title for the expense.');
      return;
    }

    if (selectedParticipants.length === 0) {
      setValidationError('At least one participant must be included in the split.');
      return;
    }

    let finalSplits: { participantId: string; amountInExpenseCurrency: number }[] = [];

    if (splitType === 'equal') {
      finalSplits = calculateEqualSplits(numAmount, currency, selectedParticipants);
    } else {
      const splitsToCheck = selectedParticipants.map((id) => ({
        participantId: id,
        amountInExpenseCurrency: parseFloat(customSplits[id] || '0') || 0,
      }));

      if (splitsToCheck.some((s) => s.amountInExpenseCurrency < 0)) {
        setValidationError('Custom split amounts cannot be negative.');
        return;
      }

      const validation = validateCustomSplits(numAmount, currency, splitsToCheck);
      if (!validation.isValid) {
        const currMeta = getCurrencyMeta(currency);
        setValidationError(
          `Custom splits sum must match total exactly. Discrepancy: ${
            validation.difference > 0 ? '+' : ''
          }${validation.difference.toFixed(currMeta.decimals)} ${currency}`
        );
        return;
      }

      finalSplits = splitsToCheck;
    }

    const newExpense: Expense = {
      id: editingExpense
        ? editingExpense.id
        : `exp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: title.trim(),
      amount: numAmount,
      currency,
      paidById,
      splitType,
      splits: finalSplits,
      createdAt: editingExpense ? editingExpense.createdAt : new Date().toISOString(),
      category,
    };

    onSaveExpense(newExpense);
    if (editingExpense) {
      onCancelEdit();
    } else {
      resetForm();
    }
  };

  const parsedAmount = parseFloat(amount) || 0;
  const customSum = selectedParticipants.reduce(
    (sum, id) => sum + (parseFloat(customSplits[id] || '0') || 0),
    0
  );
  const remaining = Number((parsedAmount - customSum).toFixed(2));

  return (
    <section className="bg-surface dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-6 sm:p-7 transition-colors duration-200">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-6 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-50 tracking-tight">
            {editingExpense ? 'Edit Expense Entry' : 'Record New Expense'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Log shared costs in any currency with automatic precision conversion
          </p>
        </div>
        {editingExpense && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 flex items-center gap-1.5 font-medium px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel Edit</span>
          </button>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="mb-5 p-3 bg-debt-50 dark:bg-rose-950/40 border border-debt-200 dark:border-rose-900/60 rounded-lg text-xs text-debt-700 dark:text-rose-300 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-debt-600 dark:text-rose-400" />
          <span>{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Row 1: Title and Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="expense-title"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2"
            >
              Description / Memo *
            </label>
            <input
              id="expense-title"
              type="text"
              required
              placeholder="e.g. Train to Zurich, Grocery haul, Dinner"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-brand-600 focus:ring-1 focus:ring-brand-600 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="expense-category"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2"
            >
              Category
            </label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-sm px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-600 bg-white dark:bg-slate-800/70 transition-colors"
            >
              <option value="General">General</option>
              <option value="Food & Dining">Food & Dining</option>
              <option value="Transportation">Transportation</option>
              <option value="Lodging">Lodging</option>
              <option value="Activities">Activities</option>
              <option value="Supplies">Supplies</option>
            </select>
          </div>
        </div>

        {/* Row 2: Amount, Currency, and Payer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="expense-amount"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2"
            >
              Amount *
            </label>
            <input
              id="expense-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full text-sm font-mono font-semibold px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-brand-600 focus:ring-1 focus:ring-brand-600 amount transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="expense-currency"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2"
            >
              Currency *
            </label>
            <select
              id="expense-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full text-sm font-mono font-medium px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-600 bg-white dark:bg-slate-800/70 transition-colors"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-white dark:bg-slate-900">
                  {c.code} — {c.name} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="expense-payer"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2"
            >
              Paid By *
            </label>
            <select
              id="expense-payer"
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className="w-full text-sm font-medium px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-600 bg-white dark:bg-slate-800/70 transition-colors"
            >
              {participants.map((p) => (
                <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Split Mode Selector & Participants Selector */}
        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Split Mode
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setSplitType('equal')}
                className={`px-3.5 py-1.5 rounded-md font-medium transition-all ${
                  splitType === 'equal'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 font-semibold shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Equal Split
              </button>
              <button
                type="button"
                onClick={() => {
                  setSplitType('custom');
                  if (Object.keys(customSplits).length === 0) {
                    handleSplitEvenlyIntoCustom();
                  }
                }}
                className={`px-3.5 py-1.5 rounded-md font-medium transition-all ${
                  splitType === 'custom'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 font-semibold shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Custom Amounts
              </button>
            </div>
          </div>

          {/* Participant Inclusion Chips */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Included in this expense:
              </span>
              <button
                type="button"
                onClick={() => setSelectedParticipants(participants.map((p) => p.id))}
                className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
              >
                Select All
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {participants.map((p) => {
                const isSelected = selectedParticipants.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleParticipant(p.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors border ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-brand-600 text-white border-slate-900 dark:border-brand-600 font-semibold'
                        : 'bg-white dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {isSelected ? <Check className="w-3.5 h-3.5" /> : null}
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Split breakdown */}
          {splitType === 'custom' && (
            <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-slate-200 dark:border-slate-700">
                <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Split className="w-3.5 h-3.5" />
                  Custom Share per Participant ({currency})
                </span>
                <button
                  type="button"
                  onClick={handleSplitEvenlyIntoCustom}
                  className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  Distribute Evenly
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedParticipants.map((id) => {
                  const p = participants.find((item) => item.id === id);
                  if (!p) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {p.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-400 font-mono">
                          {currency}
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={customSplits[id] ?? ''}
                          onChange={(e) => handleCustomSplitChange(id, e.target.value)}
                          className="w-24 text-right text-xs font-mono px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-brand-600 amount"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 dark:text-slate-400 font-mono">
                  Allocated:{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200 amount">
                    {customSum.toFixed(2)}
                  </span>{' '}
                  / {parsedAmount.toFixed(2)} {currency}
                </span>
                <span
                  className={`font-mono font-semibold amount ${
                    remaining === 0
                      ? 'text-positive-600 dark:text-positive-400'
                      : 'text-debt-600 dark:text-debt-400'
                  }`}
                >
                  {remaining === 0
                    ? '✓ Balanced'
                    : `Diff: ${remaining > 0 ? '+' : ''}${remaining.toFixed(2)}`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-brand-600 dark:focus:ring-offset-slate-900"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{editingExpense ? 'Save Changes' : 'Record Expense'}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
