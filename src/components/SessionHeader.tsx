import React, { useState } from 'react';
import {
  CurrencyCode,
  ExchangeRateMap,
  Participant,
  SUPPORTED_CURRENCIES,
} from '../types/splitter';
import {
  RefreshCw,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Users,
  Plus,
  Trash2,
} from 'lucide-react';

interface SessionHeaderProps {
  sessionName: string;
  baseCurrency: CurrencyCode;
  exchangeRates: ExchangeRateMap;
  participants: Participant[];
  isLoadingRates: boolean;
  rateError: string | null;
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
    <header className="border-b border-slate-200 bg-surface sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Title & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-slate-900 text-white flex items-center justify-center font-mono font-bold text-sm tracking-tighter">
            FX
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 tracking-tight">
                {sessionName}
              </h1>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                Swiss Utility Ledger
              </span>
            </div>
            <p className="text-xs text-slate-500 font-sans">
              Precision multi-currency expense splitting with zero-drift settlement
            </p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center flex-wrap gap-2 sm:gap-3">
          {/* Manage Participants Button */}
          <button
            onClick={() => setShowParticipantsModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded border border-slate-200 text-slate-700 bg-surface hover:bg-slate-50 transition-colors"
            title="Manage Participants"
          >
            <Users className="w-3.5 h-3.5 text-slate-500" />
            <span>{participants.length} Participants</span>
          </button>

          {/* Base Settlement Currency Selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded px-2 py-1">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Base:
            </span>
            <select
              value={baseCurrency}
              onChange={(e) => onSetBaseCurrency(e.target.value)}
              aria-label="Select base settlement currency"
              className="bg-transparent text-xs font-semibold text-slate-900 border-none outline-none cursor-pointer focus:ring-0 pr-1"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>

          {/* FX Status Badge & Rates Drawer trigger */}
          <button
            onClick={() => setShowFxModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded border border-slate-200 bg-white hover:border-slate-300 transition-colors"
          >
            {exchangeRates.source === 'live' ? (
              <span className="flex items-center gap-1 text-positive-600">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="font-semibold">Live FX</span>
              </span>
            ) : exchangeRates.source === 'manual' ? (
              <span className="flex items-center gap-1 text-brand-600">
                <Sliders className="w-3.5 h-3.5" />
                <span className="font-semibold">Manual Rates</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-warning-600">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="font-semibold">Fallback FX</span>
              </span>
            )}
            <span className="text-[10px] text-slate-400 font-mono">
              {Object.keys(exchangeRates.rates).length} pairs
            </span>
          </button>

          {/* Refresh FX Rates */}
          <button
            onClick={onRefreshRates}
            disabled={isLoadingRates}
            title="Refresh Live Exchange Rates"
            aria-label="Refresh exchange rates"
            className={`p-1.5 rounded border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors ${
              isLoadingRates ? 'animate-spin text-brand-600' : ''
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          {/* Reset / Demo dropdown */}
          <div className="flex items-center border-l border-slate-200 pl-2 gap-1.5">
            <button
              onClick={() => {
                if (window.confirm('Reset all expenses and start fresh?')) {
                  onResetSession();
                }
              }}
              title="Reset session"
              className="text-xs text-slate-500 hover:text-debt-600 px-2 py-1 rounded hover:bg-debt-50 transition-colors flex items-center gap-1 font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              onClick={onLoadDemo}
              title="Load demo data"
              className="text-xs text-brand-600 hover:text-brand-700 px-2 py-1 rounded hover:bg-brand-50 transition-colors font-medium"
            >
              Demo Data
            </button>
          </div>
        </div>
      </div>

      {/* Non-blocking rate fallback notification banner */}
      {rateError && (
        <div className="bg-warning-50 border-t border-warning-200 px-4 py-1.5 text-xs text-warning-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning-600 shrink-0" />
            <span>
              {rateError} - You can review or manually override rates in the FX panel.
            </span>
          </div>
          <button
            onClick={() => setShowFxModal(true)}
            className="text-xs underline font-semibold hover:text-warning-900"
          >
            Edit Rates
          </button>
        </div>
      )}

      {/* FX Rates Modal / Slide-over */}
      {showFxModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exchange Rate Matrix"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-surface rounded border border-slate-200 max-w-md w-full shadow-lg p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Exchange Rate Matrix
                </h3>
                <p className="text-xs text-slate-500">
                  Base settlement currency: <span className="font-semibold text-slate-900">{baseCurrency}</span>
                </p>
              </div>
              <button
                onClick={() => setShowFxModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <div className="py-3 max-h-72 overflow-y-auto space-y-2 text-xs">
              <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-200">
                Formula: <span className="font-mono">1 [Currency] = Rate × {baseCurrency}</span>.
                You can manually adjust any rate below if offline or if special agreed exchange rates apply.
              </div>

              {SUPPORTED_CURRENCIES.map((curr) => {
                const currentRate = exchangeRates.rates[curr.code] ?? 1.0;
                const isBase = curr.code === baseCurrency;
                return (
                  <div
                    key={curr.code}
                    className="flex items-center justify-between p-2 rounded border border-slate-100 bg-slate-50/50 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                        {curr.code}
                      </span>
                      <span className="text-slate-600">{curr.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400 font-mono text-[11px]">=</span>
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
                        className={`w-28 text-right font-mono text-xs px-2 py-1 rounded border ${
                          isBase
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            : 'bg-white border-slate-300 text-slate-900 focus:border-brand-600 focus:ring-1 focus:ring-brand-600'
                        } amount`}
                      />
                      <span className="font-mono text-slate-500 text-[10px] w-8">
                        {baseCurrency}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">
                Source: <span className="font-medium text-slate-700 capitalize">{exchangeRates.source}</span> ({new Date(exchangeRates.updatedAt).toLocaleTimeString()})
              </span>
              <button
                onClick={() => setShowFxModal(false)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 transition-colors"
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
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-surface rounded border border-slate-200 max-w-md w-full shadow-lg p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Manage Participants
                </h3>
                <p className="text-xs text-slate-500">
                  Active participants involved in splits (minimum 2)
                </p>
              </div>
              <button
                onClick={() => {
                  setShowParticipantsModal(false);
                  setParticipantError(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {participantError && (
              <div className="mt-2.5 p-2 bg-debt-50 border border-debt-200 rounded text-xs text-debt-700">
                {participantError}
              </div>
            )}

            <form onSubmit={handleAddParticipant} className="flex gap-2 my-3">
              <input
                type="text"
                placeholder="Participant name (e.g. Sarah, David)"
                value={newParticipantName}
                onChange={(e) => setNewParticipantName(e.target.value)}
                className="flex-1 text-xs px-3 py-2 rounded border border-slate-300 focus:outline-none focus:border-brand-600"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-slate-900 text-white text-xs font-semibold rounded hover:bg-slate-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2 rounded border border-slate-100 bg-slate-50/50 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs uppercase">
                      {p.name.charAt(0)}
                    </div>
                    <span className="text-xs font-semibold text-slate-800">
                      {p.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(p.id)}
                    className="text-slate-400 hover:text-debt-600 p-1 transition-colors"
                    title={`Remove ${p.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-4 mt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => {
                  setShowParticipantsModal(false);
                  setParticipantError(null);
                }}
                className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 transition-colors"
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
