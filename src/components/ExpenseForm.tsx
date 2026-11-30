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

  // Selection of participants involved
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    participants.map((p) => p.id)
  );

  // Custom split amounts mapped by participantId
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sync state if editing an existing expense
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

  // Ensure paidById remains valid when participants change
  useEffect(() => {
    if (participants.length > 0 && !participants.some((p) => p.id === paidById)) {
      setPaidById(participants[0].id);
    }
    // Default select all if new session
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
    setSelectedParticipants((prev) => {
      const next = prev.includes(id)
        ? prev.filter((pId) => pId !== id)
        : [...prev, id];
      return next;
    });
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
      // Validate custom split
      const splitsToCheck = selectedParticipants.map((id) => ({
        participantId: id,
        amountInExpenseCurrency: parseFloat(customSplits[id] || '0') || 0,
      }));

      // Check for negatives
      if (splitsToCheck.some((s) => s.amountInExpenseCurrency < 0)) {
        setValidationError('Custom split amounts cannot be negative.');
        return;
      }

      const validation = validateCustomSplits(numAmount, currency, splitsToCheck);
      if (!validation.isValid) {
        const currMeta = getCurrencyMeta(currency);
        setValidationError(
          `Custom splits sum must match total exactly. Discrepancy: ${validation.difference > 0 ? '+' : ''}${validation.difference.toFixed(
            currMeta.decimals
          )} ${currency}`
        );
        return;
      }

      finalSplits = splitsToCheck;
    }

    const newExpense: Expense = {
      id: editingExpense ? editingExpense.id : `exp-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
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
    <div className="bg-surface rounded border border-slate-200 p-5 mb-6">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-bold text-slate-900 tracking-tight">
            {editingExpense ? 'Edit Expense Entry' : 'Record New Expense'}
          </h2>
          <p className="text-xs text-slate-500">
            Log shared costs in any currency with automatic precision conversion
          </p>
        </div>
        {editingExpense && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 font-medium px-2 py-1 rounded hover:bg-slate-100"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel Edit</span>
          </button>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="mb-4 p-2.5 bg-debt-50 border border-debt-200 rounded text-xs text-debt-700 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-debt-600" />
          <span>{validationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Row 1: Title and Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="expense-title"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1"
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
              className="w-full text-xs px-3 py-2 rounded border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
            />
          </div>

          <div>
            <label
              htmlFor="expense-category"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Category
            </label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-xs px-2.5 py-2 rounded border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-600 bg-white"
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="expense-amount"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Amount *
            </label>
            <div className="relative">
              <input
                id="expense-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full text-xs font-mono font-semibold px-3 py-2 rounded border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-600 focus:ring-1 focus:ring-brand-600 amount"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="expense-currency"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Currency *
            </label>
            <select
              id="expense-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full text-xs font-mono font-medium px-2.5 py-2 rounded border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-600 bg-white"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="expense-payer"
              className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Paid By *
            </label>
            <select
              id="expense-payer"
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className="w-full text-xs font-medium px-2.5 py-2 rounded border border-slate-300 text-slate-900 focus:outline-none focus:border-brand-600 bg-white"
            >
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Split Mode Selector & Participants Selector */}
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              Split Mode
            </span>
            <div className="inline-flex rounded border border-slate-200 p-0.5 bg-slate-50 text-xs">
              <button
                type="button"
                onClick={() => setSplitType('equal')}
                className={`px-3 py-1 rounded font-medium transition-colors ${
                  splitType === 'equal'
                    ? 'bg-white text-slate-900 font-bold shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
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
                className={`px-3 py-1 rounded font-medium transition-colors ${
                  splitType === 'custom'
                    ? 'bg-white text-slate-900 font-bold shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Custom Amounts
              </button>
            </div>
          </div>

          {/* Participant Inclusion Chips */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-slate-500">
                Included in this expense:
              </span>
              <button
                type="button"
                onClick={() => setSelectedParticipants(participants.map((p) => p.id))}
                className="text-[11px] text-brand-600 hover:underline"
              >
                Select All
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {participants.map((p) => {
                const isSelected = selectedParticipants.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleParticipant(p.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 font-medium'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {isSelected ? <Check className="w-3 h-3" /> : null}
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Split breakdown if Custom mode selected */}
          {splitType === 'custom' && (
            <div className="mt-3 p-3 bg-slate-50 rounded border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-200">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <Split className="w-3.5 h-3.5" />
                  Custom Share per Participant ({currency})
                </span>
                <button
                  type="button"
                  onClick={handleSplitEvenlyIntoCustom}
                  className="text-[11px] text-brand-600 hover:underline"
                >
                  Distribute Evenly
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedParticipants.map((id) => {
                  const p = participants.find((item) => item.id === id);
                  if (!p) return null;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-slate-200"
                    >
                      <span className="text-xs font-medium text-slate-800">
                        {p.name}
                      </span>
                      <div className="flex items-center gap-1">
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
                          className="w-24 text-right text-xs font-mono px-2 py-1 rounded border border-slate-300 focus:outline-none focus:border-brand-600 amount"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Real-time Custom balance verification */}
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-mono">
                  Allocated: <span className="font-semibold amount">{customSum.toFixed(2)}</span> / {parsedAmount.toFixed(2)} {currency}
                </span>
                <span
                  className={`font-mono font-semibold amount ${
                    remaining === 0
                      ? 'text-positive-600'
                      : 'text-debt-600'
                  }`}
                >
                  {remaining === 0 ? '✓ Balanced' : `Diff: ${remaining > 0 ? '+' : ''}${remaining.toFixed(2)}`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded shadow-sm transition-colors focus:ring-2 focus:ring-offset-1 focus:ring-brand-600"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{editingExpense ? 'Save Changes' : 'Record Expense'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
