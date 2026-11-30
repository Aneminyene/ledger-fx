import React, { useState } from 'react';
import {
  CurrencyCode,
  Expense,
  Participant,
} from '../types/splitter';
import { formatCurrency } from '../utils/money';
import { convertToBaseCurrency } from '../utils/settlement';
import {
  Edit3,
  Trash2,
  Receipt,
  Filter,
  Calendar,
} from 'lucide-react';

interface ExpenseListProps {
  expenses: Expense[];
  participants: Participant[];
  baseCurrency: CurrencyCode;
  rates: Record<CurrencyCode, number>;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  participants,
  baseCurrency,
  rates,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [filterParticipant, setFilterParticipant] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const getParticipantName = (id: string) =>
    participants.find((p) => p.id === id)?.name || 'Unknown';

  // Filtered expenses
  const filtered = expenses.filter((exp) => {
    const matchesSearch =
      exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exp.category && exp.category.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesParticipant =
      filterParticipant === 'all' ||
      exp.paidById === filterParticipant ||
      exp.splits.some((s) => s.participantId === filterParticipant);

    return matchesSearch && matchesParticipant;
  });

  // Total expenditure in base currency
  const totalInBase = expenses.reduce((sum, exp) => {
    return sum + convertToBaseCurrency(exp.amount, exp.currency, baseCurrency, rates);
  }, 0);

  if (expenses.length === 0) {
    return (
      <div className="bg-surface rounded border border-slate-200 p-8 text-center">
        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <Receipt className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 mb-1">
          No Expenses Recorded Yet
        </h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
          Add your first shared expense above. You can split across any currency with automatic precision conversion.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded border border-slate-200 overflow-hidden">
      {/* Header bar */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Expense Ledger
            </h2>
            <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              {expenses.length} entries
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Total ledger volume: <span className="font-semibold text-slate-900 amount">{formatCurrency(totalInBase, baseCurrency, true)}</span>
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded px-2 py-1">
            <Filter className="w-3 h-3 text-slate-400" />
            <select
              value={filterParticipant}
              onChange={(e) => setFilterParticipant(e.target.value)}
              className="bg-transparent text-xs text-slate-700 outline-none cursor-pointer"
            >
              <option value="all">All Participants</option>
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="Search memo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-xs px-2.5 py-1 rounded border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-brand-600 w-32 sm:w-40"
          />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2.5 px-4">Date & Memo</th>
              <th className="py-2.5 px-3">Payer</th>
              <th className="py-2.5 px-3 text-right">Original Amount</th>
              <th className="py-2.5 px-3 text-right">Base Equivalent ({baseCurrency})</th>
              <th className="py-2.5 px-3">Split Breakdown</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((exp) => {
              const baseEquiv = convertToBaseCurrency(
                exp.amount,
                exp.currency,
                baseCurrency,
                rates
              );
              const isDifferentCurrency = exp.currency !== baseCurrency;
              const payerName = getParticipantName(exp.paidById);

              return (
                <tr
                  key={exp.id}
                  className="hover:bg-slate-50/80 transition-colors group"
                >
                  {/* Title & Category */}
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">
                      {exp.title}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                      <span className="flex items-center gap-0.5">
                        <Calendar className="w-3 h-3" />
                        {new Date(exp.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      {exp.category && (
                        <>
                          <span>•</span>
                          <span className="text-slate-500 font-medium">
                            {exp.category}
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  {/* Payer */}
                  <td className="py-3 px-3">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/60 text-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                      {payerName}
                    </span>
                  </td>

                  {/* Original Amount with Badge */}
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-mono font-bold text-slate-900 text-xs amount">
                        {formatCurrency(exp.amount, exp.currency)}
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {exp.currency}
                      </span>
                    </div>
                  </td>

                  {/* Base Equivalent */}
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-900 amount">
                      {formatCurrency(baseEquiv, baseCurrency)}
                    </div>
                    {isDifferentCurrency && (
                      <div className="text-[10px] text-slate-400 font-mono">
                        @ {rates[exp.currency] ? rates[exp.currency].toFixed(4) : '1.0000'}
                      </div>
                    )}
                  </td>

                  {/* Split Breakdown */}
                  <td className="py-3 px-3">
                    <div className="text-[11px] text-slate-600 flex flex-wrap gap-1 max-w-xs">
                      {exp.splits.map((split) => {
                        const pName = getParticipantName(split.participantId);
                        return (
                          <span
                            key={split.participantId}
                            className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[10px] text-slate-600 font-mono"
                            title={`${pName}: ${split.amountInExpenseCurrency} ${exp.currency}`}
                          >
                            {pName}: <span className="font-medium amount">{split.amountInExpenseCurrency}</span>
                          </span>
                        );
                      })}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onEditExpense(exp)}
                        className="p-1 rounded text-slate-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                        title="Edit expense"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete "${exp.title}"?`)) {
                            onDeleteExpense(exp.id);
                          }
                        }}
                        className="p-1 rounded text-slate-400 hover:text-debt-600 hover:bg-debt-50 transition-colors"
                        title="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
