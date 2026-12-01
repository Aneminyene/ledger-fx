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

  const totalInBase = expenses.reduce((sum, exp) => {
    return sum + convertToBaseCurrency(exp.amount, exp.currency, baseCurrency, rates);
  }, 0);

  if (expenses.length === 0) {
    return (
      <section className="bg-surface dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-10 text-center transition-colors duration-200">
        <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-4">
          <Receipt className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1.5">
          No Expenses Recorded Yet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
          Add your first shared expense above. You can split across any currency with automatic precision conversion.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-surface dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors duration-200">
      {/* Header bar */}
      <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50 tracking-tight">
              Expense Ledger
            </h2>
            <span className="text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {expenses.length} entries
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Total ledger volume:{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100 amount">
              {formatCurrency(totalInBase, baseCurrency, true)}
            </span>
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={filterParticipant}
              onChange={(e) => setFilterParticipant(e.target.value)}
              aria-label="Filter expenses by participant"
              className="bg-transparent text-xs text-slate-700 dark:text-slate-200 outline-none cursor-pointer w-full"
            >
              <option value="all" className="bg-white dark:bg-slate-900">All Participants</option>
              {participants.map((p) => (
                <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">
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
            className="text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-brand-600 sm:w-44 transition-colors"
          />
        </div>
      </div>

      {/* Mobile / Tablet Card View */}
      <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800">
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
            <div key={exp.id} className="p-5 space-y-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                    {exp.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(exp.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    {exp.category && (
                      <>
                        <span>•</span>
                        <span>{exp.category}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>
                      Paid by <strong className="text-slate-700 dark:text-slate-200">{payerName}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditExpense(exp)}
                    className="p-2 rounded-lg text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                    title="Edit expense"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${exp.title}"?`)) {
                        onDeleteExpense(exp.id);
                      }
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:text-debt-600 dark:hover:text-debt-400 hover:bg-debt-50 dark:hover:bg-debt-950/30 transition-colors"
                    title="Delete expense"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-50 amount">
                    {formatCurrency(exp.amount, exp.currency)}
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {exp.currency}
                  </span>
                </div>

                <div className="text-right">
                  <div className="font-mono font-semibold text-sm text-slate-800 dark:text-slate-200 amount">
                    {formatCurrency(baseEquiv, baseCurrency)} {baseCurrency}
                  </div>
                  {isDifferentCurrency && (
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                      @ {rates[exp.currency] ? rates[exp.currency].toFixed(4) : '1.0000'}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {exp.splits.map((split) => {
                  const pName = getParticipantName(split.participantId);
                  return (
                    <span
                      key={split.participantId}
                      className="bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 font-mono"
                    >
                      {pName}: <span className="font-semibold amount">{split.amountInExpenseCurrency}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Ledger Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th className="py-3.5 px-5">Date & Memo</th>
              <th className="py-3.5 px-4">Payer</th>
              <th className="py-3.5 px-4 text-right">Original Amount</th>
              <th className="py-3.5 px-4 text-right">Base ({baseCurrency})</th>
              <th className="py-3.5 px-4">Split Breakdown</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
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
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
                >
                  <td className="py-4 px-5">
                    <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {exp.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(exp.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      {exp.category && (
                        <>
                          <span>•</span>
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            {exp.category}
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md border border-slate-200/60 dark:border-slate-700 text-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500"></span>
                      {payerName}
                    </span>
                  </td>

                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-xs amount">
                        {formatCurrency(exp.amount, exp.currency)}
                      </span>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {exp.currency}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-right whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 amount">
                      {formatCurrency(baseEquiv, baseCurrency)}
                    </div>
                    {isDifferentCurrency && (
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                        @ {rates[exp.currency] ? rates[exp.currency].toFixed(4) : '1.0000'}
                      </div>
                    )}
                  </td>

                  <td className="py-4 px-4">
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap gap-1.5 max-w-xs">
                      {exp.splits.map((split) => {
                        const pName = getParticipantName(split.participantId);
                        return (
                          <span
                            key={split.participantId}
                            className="bg-white dark:bg-slate-800/80 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-300 font-mono"
                            title={`${pName}: ${split.amountInExpenseCurrency} ${exp.currency}`}
                          >
                            {pName}: <span className="font-medium amount">{split.amountInExpenseCurrency}</span>
                          </span>
                        );
                      })}
                    </div>
                  </td>

                  <td className="py-4 px-5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => onEditExpense(exp)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                        title="Edit expense"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${exp.title}"?`)) {
                            onDeleteExpense(exp.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-debt-600 dark:hover:text-debt-400 hover:bg-debt-50 dark:hover:bg-debt-950/30 transition-colors"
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
    </section>
  );
};
