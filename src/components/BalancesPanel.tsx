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
    <div className="bg-surface rounded border border-slate-200 p-5 mb-6">
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-slate-700" />
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Participant Net Balances
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Standardized in base currency ({baseCurrency}) with rounding reconciliation
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {balances.map((b) => {
          const name = getParticipantName(b.participantId);
          const isCreditor = b.netBalanceInBase > 0.001;
          const isDebtor = b.netBalanceInBase < -0.001;
          const isSettled = !isCreditor && !isDebtor;

          return (
            <div
              key={b.participantId}
              className="p-3 rounded border border-slate-200 bg-white hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center font-bold text-xs uppercase font-mono">
                    {name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{name}</h3>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Paid: {formatCurrency(b.totalPaidInBase, baseCurrency)} • Share: {formatCurrency(b.totalOwedInBase, baseCurrency)}
                    </div>
                  </div>
                </div>

                {/* Net Badge */}
                <div className="text-right">
                  <div
                    className={`font-mono font-bold text-xs amount flex items-center justify-end gap-1 ${
                      isCreditor
                        ? 'text-positive-600'
                        : isDebtor
                        ? 'text-debt-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {isCreditor && <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />}
                    {isDebtor && <ArrowDownLeft className="w-3.5 h-3.5 stroke-[2.5]" />}
                    {isSettled && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>
                      {isCreditor ? '+' : ''}
                      {formatCurrency(b.netBalanceInBase, baseCurrency)}
                    </span>
                  </div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    {isCreditor ? 'Owed to them' : isDebtor ? 'Owes group' : 'Settled up'}
                  </div>
                </div>
              </div>

              {/* Visual Balance Bar */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden flex">
                <div
                  className={`h-full ${
                    isCreditor
                      ? 'bg-positive-600 ml-auto'
                      : isDebtor
                      ? 'bg-debt-600 mr-auto'
                      : 'bg-slate-300'
                  }`}
                  style={{
                    width: `${Math.min(100, (Math.abs(b.netBalanceInBase) / (b.totalPaidInBase + b.totalOwedInBase || 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
