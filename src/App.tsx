import { useState } from 'react';
import { useSplitterState } from './hooks/useSplitterState';
import { useTheme } from './hooks/useTheme';
import { computeBalances, calculateSettlementPlan } from './utils/settlement';
import { Expense } from './types/splitter';
import { SessionHeader } from './components/SessionHeader';
import { ExpenseForm } from './components/ExpenseForm';
import { ExpenseList } from './components/ExpenseList';
import { BalancesPanel } from './components/BalancesPanel';
import { SettlementList } from './components/SettlementList';
import { ShieldCheck } from 'lucide-react';

export function App() {
  const {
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
    refreshRates,
  } = useSplitterState();

  const { theme, toggleTheme } = useTheme();
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Compute live balances and settlement transfers whenever session updates
  const balances = computeBalances(
    session.participants,
    session.expenses,
    session.baseCurrency,
    session.exchangeRates.rates
  );

  const settlements = calculateSettlementPlan(balances, session.baseCurrency);

  return (
    <div className="min-h-screen bg-canvas dark:bg-slate-950 flex flex-col font-sans transition-colors duration-200">
      {/* Precision Ledger Header */}
      <SessionHeader
        sessionName={session.name}
        baseCurrency={session.baseCurrency}
        exchangeRates={session.exchangeRates}
        participants={session.participants}
        isLoadingRates={isLoadingRates}
        rateError={rateError}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSetBaseCurrency={setBaseCurrency}
        onRefreshRates={refreshRates}
        onUpdateRate={updateRate}
        onAddParticipant={addParticipant}
        onRemoveParticipant={removeParticipant}
        onResetSession={resetSession}
        onLoadDemo={loadDemoData}
      />

      {/* Main Two-Column Ledger Workspace with generous Swiss whitespace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Primary Left Column: Expense Form + Expense Ledger (7 cols) */}
          <div className="lg:col-span-7 space-y-8">
            <ExpenseForm
              participants={session.participants}
              baseCurrency={session.baseCurrency}
              editingExpense={editingExpense}
              onSaveExpense={saveExpense}
              onCancelEdit={() => setEditingExpense(null)}
            />

            <ExpenseList
              expenses={session.expenses}
              participants={session.participants}
              baseCurrency={session.baseCurrency}
              rates={session.exchangeRates.rates}
              onEditExpense={(exp) => {
                setEditingExpense(exp);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDeleteExpense={deleteExpense}
            />
          </div>

          {/* Secondary Right Column: Balances + Settlement Plan (5 cols) */}
          <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-24">
            <BalancesPanel
              balances={balances}
              participants={session.participants}
              baseCurrency={session.baseCurrency}
            />

            <SettlementList
              transfers={settlements}
              participants={session.participants}
              baseCurrency={session.baseCurrency}
            />

            {/* Swiss Utility Spec Footnote & Integrity Indicator */}
            <div className="p-5 sm:p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-surface dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-xs space-y-2.5 transition-colors duration-200">
              <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-positive-600 dark:text-positive-400 shrink-0" />
                <span>Zero-Drift Subunit Arithmetic Active</span>
              </div>
              <p className="text-xs leading-relaxed">
                All conversions are computed in integer minor units (cents/kobo) with deterministic remainder distribution. Foreign expenses map into base{' '}
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                  {session.baseCurrency}
                </span>{' '}
                with instant debt graph minimization.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-surface dark:bg-slate-900 py-5 text-center text-xs text-slate-400 dark:text-slate-500 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Multi-Currency Expense Splitter • Swiss Utility Ledger</span>
          <span className="font-mono text-[11px]">Tabular Numbers & IEEE 754 Safe</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
