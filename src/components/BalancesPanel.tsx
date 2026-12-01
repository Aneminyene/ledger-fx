import React from 'react';
import {
  CurrencyCode,
  Participant,
  ParticipantBalance,
} from '../types/splitter';
import { formatCurrency } from '../utils/money';
import { Scale, ArrowUpRight, ArrowDownLeft, CheckCircle2 } from 'lucide-react';

interface BalancesPanelProps {
  balances: ParticipantBalance[];
  participants: Participant[];
  baseCurrency: CurrencyCode;
}

export const BalancesPanel: React.FC<BalancesPanelProps> = ({
  balances,
  participants,
  baseCurrency,
}) => {
  const getParticipantName = (id: string) =>
    participants.find((p) => p.id === id)?.name || 'Unknown';

  return (
    <section className="bg-surface dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 p-6 sm:p-7 transition-colors duration-200">
      <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-slate-700 dark:text-slate-300" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50 tracking-tight">
              Participant Net Balances
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Standardized in base currency ({baseCurrency}) with rounding reconciliation
          </p>
        </div>
      </div>

      <div className="space-y-3.5">
        {balances.map((b) => {
          const name = getParticipantName(b.participantId);
          const isCreditor = b.netBalanceInBase > 0.001;
          const isDebtor = b.netBalanceInBase < -0.001;
          const isSettled = !isCreditor && !isDebtor;

          return (
            <div
              key={b.participantId}
              className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex items-center justify-center font-bold text-xs uppercase font-mono shrink-0">
                    {name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{name}</h3>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                      Paid: {formatCurrency(b.totalPaidInBase, baseCurrency)} • Share:{' '}
                      {formatCurrency(b.totalOwedInBase, baseCurrency)}
                    </div>
                  </div>
                </div>

                {/* Net Badge */}
                <div className="text-right ml-auto">
                  <div
                    className={`font-mono font-bold text-sm amount flex items-center justify-end gap-1 ${
                      isCreditor
                        ? 'text-positive-600 dark:text-positive-400'
                        : isDebtor
                        ? 'text-debt-600 dark:text-debt-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isCreditor && <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />}
                    {isDebtor && <ArrowDownLeft className="w-4 h-4 stroke-[2.5]" />}
                    {isSettled && <CheckCircle2 className="w-4 h-4" />}
                    <span>
                      {isCreditor ? '+' : ''}
                      {formatCurrency(b.netBalanceInBase, baseCurrency)}
                    </span>
                  </div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500 mt-0.5">
                    {isCreditor ? 'Owed to them' : isDebtor ? 'Owes group' : 'Settled up'}
                  </div>
                </div>
              </div>

              {/* Visual Balance Bar */}
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-300 ${
                    isCreditor
                      ? 'bg-positive-600 dark:bg-positive-500 ml-auto'
                      : isDebtor
                      ? 'bg-debt-600 dark:bg-debt-500 mr-auto'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      (Math.abs(b.netBalanceInBase) /
                        (b.totalPaidInBase + b.totalOwedInBase || 1)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
