import React, { useState } from 'react';
import {
  CurrencyCode,
  ExchangeRateMap,
  Participant,
  SUPPORTED_CURRENCIES,
} from '../types/splitter';
import { Theme } from '../hooks/useTheme';
import {
  RefreshCw,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Users,
  Plus,
  Trash2,
  Sun,
  Moon,
} from 'lucide-react';

interface SessionHeaderProps {
  sessionName: string;
  baseCurrency: CurrencyCode;
  exchangeRates: ExchangeRateMap;
  participants: Participant[];
  isLoadingRates: boolean;
  rateError: string | null;
  theme: Theme;
  onToggleTheme: () => void;
  onSetBaseCurrency: (base: CurrencyCode) => void;
  onRefreshRates: () => void;
  onUpdateRate: (currency: CurrencyCode, rate: number) => void;
  onAddParticipant: (name: string) => void;
  onRemoveParticipant: (id: string) => { success: boolean; error?: string };
  onResetSession: () => void;
  onLoadDemo: () => void;
}

export const SessionHeader: React.FC<SessionHeaderProps> = ({
  sessionName,
  baseCurrency,
  exchangeRates,
  participants,
  isLoadingRates,
  rateError,
  theme,
  onToggleTheme,
  onSetBaseCurrency,
  onRefreshRates,
  onUpdateRate,
  onAddParticipant,
  onRemoveParticipant,
  onResetSession,
  onLoadDemo,
}) => {
  const [showFxModal, setShowFxModal] = useState(false);
  const [showParticipantsModal, setShowParticipantsModal] = useState(false);
  const [newParticipantName, setNewParticipantName] = useState('');
  const [participantError, setParticipantError] = useState<string | null>(null);

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParticipantName.trim()) return;
    onAddParticipant(newParticipantName.trim());
    setNewParticipantName('');
    setParticipantError(null);
  };

  const handleRemove = (id: string) => {
    const res = onRemoveParticipant(id);
    if (!res.success) {
      setParticipantError(res.error || 'Failed to remove participant');
    } else {
      setParticipantError(null);
    }
  };

  return (
    <header className="border-b border-slate-200 dark:border-slate-800 bg-surface/95 dark:bg-slate-900/95 backdrop-blur-sm sticky top-0 z-20 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Top Row: Brand & Theme Toggle (mobile) */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-brand-600 text-white flex items-center justify-center font-mono font-bold text-sm tracking-tighter shrink-0">
              FX
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                  {sessionName}
                </h1>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Swiss Utility Ledger
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-0.5 hidden sm:block">
                Precision multi-currency expense splitting with zero-drift settlement
              </p>
            </div>
          </div>

          {/* Theme toggle visible on mobile top-right */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Manage Participants Button */}
          <button
            type="button"
            onClick={() => setShowParticipantsModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-surface dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 transition-colors"
            title="Manage Participants"
          >
            <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>{participants.length} Participants</span>
          </button>

          {/* Base Settlement Currency Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Base:
            </span>
            <select
              value={baseCurrency}
              onChange={(e) => onSetBaseCurrency(e.target.value)}
              aria-label="Select base settlement currency"
              className="bg-transparent text-xs font-semibold text-slate-900 dark:text-slate-100 border-none outline-none cursor-pointer focus:ring-0 pr-1"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* FX Status Badge & Rates Drawer trigger */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowFxModal(true)}
              className="inline-flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
            >
              {exchangeRates.source === 'live' ? (
                <span className="flex items-center gap-1.5 text-positive-600 dark:text-positive-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span className="font-semibold">Live FX</span>
                </span>
              ) : exchangeRates.source === 'manual' ? (
                <span className="flex items-center gap-1.5 text-brand-600 dark:text-brand-400">
                  <Sliders className="w-3.5 h-3.5" />
                  <span className="font-semibold">Manual Rates</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-warning-600 dark:text-warning-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span className="font-semibold">Fallback FX</span>
                </span>
              )}
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono hidden sm:inline">
                {Object.keys(exchangeRates.rates).length} pairs
              </span>
            </button>

            {/* Refresh FX Rates */}
            <button
              type="button"
              onClick={onRefreshRates}
              disabled={isLoadingRates}
              title="Refresh Live Exchange Rates"
              aria-label="Refresh exchange rates"
              className={`p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                isLoadingRates ? 'animate-spin text-brand-600 dark:text-brand-400' : ''
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Session Actions + Desktop Theme Toggle */}
          <div className="flex items-center sm:border-l border-slate-200 dark:border-slate-700 sm:pl-3 gap-2">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all expenses and start fresh?')) {
                  onResetSession();
                }
              }}
              title="Reset session"
              className="text-xs text-slate-600 dark:text-slate-300 hover:text-debt-600 dark:hover:text-debt-400 px-2.5 py-2 rounded-lg hover:bg-debt-50 dark:hover:bg-debt-950/30 transition-colors flex items-center gap-1.5 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={onLoadDemo}
              title="Load demo data"
              className="text-xs text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 px-2.5 py-2 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors font-semibold"
            >
              Demo Data
            </button>

            {/* Desktop Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Non-blocking rate fallback notification banner */}
      {rateError && (
        <div className="bg-warning-50 dark:bg-amber-950/50 border-t border-amber-200 dark:border-amber-900/60 px-4 sm:px-6 lg:px-10 py-2 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning-600 dark:text-warning-400 shrink-0" />
            <span>
              {rateError} — You can review or manually override rates in the FX panel.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowFxModal(true)}
            className="text-xs underline font-semibold hover:text-amber-950 dark:hover:text-amber-100"
          >
            Edit Rates
          </button>
        </div>
      )}

      {/* FX Rates Modal */}
      {showFxModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exchange Rate Matrix"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-surface dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-md w-full shadow-xl p-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Exchange Rate Matrix
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Base settlement currency:{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {baseCurrency}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFxModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl leading-none p-1"
              >
                &times;
              </button>
            </div>

            <div className="py-4 overflow-y-auto space-y-2.5 text-xs flex-1">
              <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-lg border border-slate-200 dark:border-slate-700 leading-relaxed">
                Formula: <span className="font-mono font-semibold">1 [Currency] = Rate × {baseCurrency}</span>.
                Manually adjust any rate below if offline or if agreed rates apply.
              </div>

              {SUPPORTED_CURRENCIES.map((curr) => {
                const currentRate = exchangeRates.rates[curr.code] ?? 1.0;
                const isBase = curr.code === baseCurrency;
                return (
                  <div
                    key={curr.code}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 px-2 py-1 rounded border border-slate-200 dark:border-slate-700">
                        {curr.code}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{curr.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 font-mono text-xs">=</span>
                      <input
                        type="number"
                        step="0.000001"
                        min="0.000001"
                        disabled={isBase}
                        value={isBase ? 1.0 : currentRate}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val) && val > 0) {
                            onUpdateRate(curr.code, val);
                          }
                        }}
                        className={`w-28 text-right font-mono text-xs px-2.5 py-1.5 rounded-md border ${
                          isBase
                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed'
                            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:border-brand-600 focus:ring-1 focus:ring-brand-600'
                        } amount`}
                      />
                      <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px] w-8">
                        {baseCurrency}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Source:{' '}
                <span className="font-medium text-slate-700 dark:text-slate-300 capitalize">
                  {exchangeRates.source}
                </span>{' '}
                ({new Date(exchangeRates.updatedAt).toLocaleTimeString()})
              </span>
              <button
                type="button"
                onClick={() => setShowFxModal(false)}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-brand-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-brand-700 transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Participants Manager Modal */}
      {showParticipantsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage Participants"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-surface dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-md w-full shadow-xl p-6 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  Manage Participants
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Active participants involved in splits (minimum 2)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowParticipantsModal(false);
                  setParticipantError(null);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl leading-none p-1"
              >
                &times;
              </button>
            </div>

            {participantError && (
              <div className="mt-3 p-3 bg-debt-50 dark:bg-rose-950/40 border border-debt-200 dark:border-rose-900/60 rounded-lg text-xs text-debt-700 dark:text-rose-300">
                {participantError}
              </div>
            )}

            <form onSubmit={handleAddParticipant} className="flex gap-2.5 my-4">
              <input
                type="text"
                placeholder="Participant name (e.g. Sarah, David)"
                value={newParticipantName}
                onChange={(e) => setNewParticipantName(e.target.value)}
                className="flex-1 text-sm px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-brand-600"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-slate-900 dark:bg-brand-600 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 dark:hover:bg-brand-700 flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </form>

            <div className="space-y-2 overflow-y-auto flex-1 pr-1">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold text-xs uppercase">
                      {p.name.charAt(0)}
                    </div>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {p.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(p.id)}
                    className="text-slate-400 hover:text-debt-600 dark:hover:text-rose-400 p-1.5 transition-colors"
                    title={`Remove ${p.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowParticipantsModal(false);
                  setParticipantError(null);
                }}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
