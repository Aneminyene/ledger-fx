import { useState } from 'react';
import { useSplitterState } from './hooks/useSplitterState';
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
    <div className="min-h-screen bg-canvas flex flex-col font-sans">
      {/* Precision Ledger Header */}
      <SessionHeader
        sessionName={session.name}
        baseCurrency={session.baseCurrency}
        exchangeRates={session.exchangeRates}
        participants={session.participants}
        isLoadingRates={isLoadingRates}
        rateError={rateError}
        onSetBaseCurrency={setBaseCurrency}
        onRefreshRates={refreshRates}
        onUpdateRate={updateRate}
        onAddParticipant={addParticipant}
        onRemoveParticipant={removeParticipant}
        onResetSession={resetSession}
        onLoadDemo={loadDemoData}
      />

      {/* Main Two-Column Ledger Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Left Column: Expense Form + Expense Ledger (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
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
          <div className="lg:col-span-5 space-y-6 sticky top-20">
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
            <div className="p-4 rounded border border-slate-200 bg-surface text-slate-500 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-slate-700">
                <ShieldCheck className="w-4 h-4 text-positive-600" />
                <span>Zero-Drift Subunit Arithmetic Active</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                All conversions are computed in integer minor units (cents/kobo) with deterministic remainder distribution. Foreign expenses map into base <span className="font-mono font-medium text-slate-800">{session.baseCurrency}</span> with instant debt graph minimization.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-surface py-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Multi-Currency Expense Splitter • Swiss Utility Ledger</span>
          <span className="font-mono text-[11px]">Tabular Numbers & IEEE 754 Safe</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
