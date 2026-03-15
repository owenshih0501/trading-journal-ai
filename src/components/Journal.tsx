import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Edit2, 
  Trash2, 
  History, 
  CheckCircle2, 
  XCircle,
  ChevronDown,
  ChevronUp,
  ImageIcon,
  ExternalLink
} from 'lucide-react';
import { cn, type Trade } from '../types';

interface JournalProps {
  trades: Trade[];
  onEdit: (trade: Trade) => void;
  onDelete: (id: string) => void;
}

export default function Journal({ trades, onEdit, onDelete }: JournalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDirection, setFilterDirection] = useState<'All' | 'Buy' | 'Sell'>('All');
  const [filterResult, setFilterResult] = useState<'All' | 'Profit' | 'Loss'>('All');
  const [expandedTrade, setExpandedTrade] = useState<string | null>(null);

  const filteredTrades = useMemo(() => {
    return trades.filter(t => {
      const matchesSearch = t.symbol.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDirection = filterDirection === 'All' || t.direction === filterDirection;
      const matchesResult = filterResult === 'All' || (filterResult === 'Profit' ? t.pnl > 0 : t.pnl <= 0);
      return matchesSearch && matchesDirection && matchesResult;
    });
  }, [trades, searchTerm, filterDirection, filterResult]);

  const toggleExpand = (id: string) => {
    setExpandedTrade(expandedTrade === id ? null : id);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Filters */}
      <div className="glass p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
          <input 
            type="text" 
            placeholder="Search symbol..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select 
            value={filterDirection}
            onChange={(e) => setFilterDirection(e.target.value as any)}
            className="flex-1 sm:flex-none px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-sm outline-none cursor-pointer"
          >
            <option value="All">All Sides</option>
            <option value="Buy">Buy</option>
            <option value="Sell">Sell</option>
          </select>
          <select 
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value as any)}
            className="flex-1 sm:flex-none px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-xl text-sm outline-none cursor-pointer"
          >
            <option value="All">All Results</option>
            <option value="Profit">Profit</option>
            <option value="Loss">Loss</option>
          </select>
        </div>
      </div>

      {/* Trade List */}
      <div className="space-y-4">
        {filteredTrades.length > 0 ? filteredTrades.map((trade) => (
          <div 
            key={trade.id} 
            className={cn(
              "glass rounded-3xl overflow-hidden transition-all duration-300",
              expandedTrade === trade.id ? "ring-2 ring-zinc-200 dark:ring-zinc-700" : ""
            )}
          >
            {/* Header / Summary */}
            <div 
              onClick={() => toggleExpand(trade.id)}
              className="p-6 cursor-pointer flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs",
                  trade.direction === 'Buy' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"
                )}>
                  {trade.direction === 'Buy' ? 'B' : 'S'}
                </div>
                <div>
                  <h4 className="font-bold">{trade.symbol}</h4>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">{trade.date}</p>
                </div>
              </div>

              <div className="hidden md:grid grid-cols-3 gap-8 flex-1 max-w-md mx-8">
                <div>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Entry</p>
                  <p className="text-sm font-semibold">{trade.entryPrice.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">Exit</p>
                  <p className="text-sm font-semibold">{trade.exitPrice.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase mb-1">R-Value</p>
                  <p className="text-sm font-semibold">{trade.rValue}R</p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className={cn(
                    "text-lg font-bold tracking-tight",
                    trade.pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                  )}>
                    {trade.pnl >= 0 ? '+' : ''}{trade.pnl.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[10px] text-zinc-400 font-bold uppercase">{trade.pnlPercentage.toFixed(2)}%</p>
                </div>
                {expandedTrade === trade.id ? <ChevronUp size={20} className="text-zinc-400" /> : <ChevronDown size={20} className="text-zinc-400" />}
              </div>
            </div>

            {/* Expanded Content */}
            {expandedTrade === trade.id && (
              <div className="px-6 pb-6 pt-2 border-t border-zinc-100 dark:border-zinc-800 animate-in slide-in-from-top-2 duration-300">
                <div className="grid md:grid-cols-3 gap-8">
                  {/* Details */}
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <DetailItem label="Stop Loss" value={trade.stopLoss.toLocaleString()} />
                      <DetailItem label="Take Profit" value={trade.takeProfit.toLocaleString()} />
                      <DetailItem label="Position Size" value={trade.positionSize.toString()} />
                      <DetailItem label="Strategy" value={trade.strategy} />
                      <DetailItem label="Fee" value={`-$${Math.abs(trade.fee || 0).toFixed(2)}`} />
                      <DetailItem label="Swap" value={`$${(trade.swap || 0).toFixed(2)}`} />
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase">Plan Compliance:</span>
                      {trade.followedPlan ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">
                          <CheckCircle2 size={10} /> FOLLOWED
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded">
                          <XCircle size={10} /> DEVIATED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="space-y-4">
                    <div>
                      <p className="text-[10px] text-zinc-400 font-bold uppercase mb-2">Entry Reason</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl">
                        {trade.entryReason || 'No entry reason recorded.'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-zinc-400 font-bold uppercase mb-2">Exit Reason</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl">
                        {trade.exitReason || 'No exit reason recorded.'}
                      </p>
                    </div>
                  </div>

                  {/* Image / Actions */}
                  <div className="space-y-4">
                    <p className="text-[10px] text-zinc-400 font-bold uppercase mb-2">Screenshot</p>
                    {trade.image ? (
                      <div className="relative group rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                        <img src={trade.image} alt="Trade Screenshot" className="w-full h-auto" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button 
                            onClick={() => window.open(trade.image, '_blank')}
                            className="p-2 bg-white rounded-full text-zinc-900"
                          >
                            <ExternalLink size={16} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-video bg-zinc-100 dark:bg-zinc-800 rounded-xl flex flex-col items-center justify-center text-zinc-400 gap-2">
                        <ImageIcon size={24} strokeWidth={1} />
                        <span className="text-[10px] font-bold uppercase">No Image</span>
                      </div>
                    )}

                    <div className="flex gap-2 pt-4">
                      <button 
                        onClick={() => onEdit(trade)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-xl text-xs font-bold transition-colors"
                      >
                        <Edit2 size={14} /> Edit
                      </button>
                      <button 
                        onClick={() => onDelete(trade.id)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-rose-50 dark:bg-rose-900/10 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/20 rounded-xl text-xs font-bold transition-colors"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )) : (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-400 glass rounded-3xl border-dashed border-2">
            <History size={48} strokeWidth={1} className="mb-4 opacity-20" />
            <p className="text-sm font-medium">No trades found matching your filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <p className="text-[10px] text-zinc-400 font-bold uppercase mb-0.5">{label}</p>
      <p className="text-xs font-semibold">{value}</p>
    </div>
  );
}
