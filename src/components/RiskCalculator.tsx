import React, { useState, useMemo } from 'react';
import { Calculator, Info, TrendingUp, ShieldAlert, Target } from 'lucide-react';
import { cn } from '../types';

export default function RiskCalculator() {
  const [accountSize, setAccountSize] = useState<string>("10000");
  const [riskPercent, setRiskPercent] = useState<string>("1");
  const [entryPrice, setEntryPrice] = useState<string>("");
  const [stopLoss, setStopLoss] = useState<string>("");
  const [takeProfit, setTakeProfit] = useState<string>("");

  const results = useMemo(() => {
    const acc = parseFloat(accountSize) || 0;
    const risk = parseFloat(riskPercent) || 0;
    const entry = parseFloat(entryPrice) || 0;
    const sl = parseFloat(stopLoss) || 0;
    const tp = parseFloat(takeProfit) || 0;

    if (!acc || !risk || !entry || !sl) return null;

    const riskAmount = acc * (risk / 100);
    const riskPerUnit = Math.abs(entry - sl);
    const positionSize = riskPerUnit > 0 ? riskAmount / riskPerUnit : 0;
    
    const rewardPerUnit = Math.abs(tp - entry);
    const potentialReward = positionSize * rewardPerUnit;
    const rrRatio = riskPerUnit > 0 ? rewardPerUnit / riskPerUnit : 0;

    return {
      riskAmount,
      positionSize,
      potentialReward,
      rrRatio
    };
  }, [accountSize, riskPercent, entryPrice, stopLoss, takeProfit]);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold tracking-tight">Risk Calculator</h2>
        <p className="text-zinc-500 text-sm">Calculate your position size and risk-to-reward ratio before entering a trade.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Inputs */}
        <div className="glass p-8 rounded-3xl space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500">Account Size ($)</label>
              <input 
                type="number" 
                value={accountSize} 
                onChange={(e) => setAccountSize(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500">Risk (%)</label>
              <input 
                type="number" 
                value={riskPercent} 
                onChange={(e) => setRiskPercent(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase text-zinc-500">Entry Price</label>
            <input 
              type="number" 
              placeholder="0.00"
              value={entryPrice} 
              onChange={(e) => setEntryPrice(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500 text-danger">Stop Loss</label>
              <input 
                type="number" 
                placeholder="0.00"
                value={stopLoss} 
                onChange={(e) => setStopLoss(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold text-danger"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-500 text-success">Take Profit</label>
              <input 
                type="number" 
                placeholder="0.00"
                value={takeProfit} 
                onChange={(e) => setTakeProfit(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all font-bold text-success"
              />
            </div>
          </div>

          <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl flex items-start gap-3">
            <Info size={16} className="text-blue-500 mt-0.5" />
            <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
              Position size is calculated based on the distance between Entry and Stop Loss, ensuring you only lose the specified risk percentage of your account.
            </p>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-6">
          <div className="glass p-8 rounded-3xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 overflow-hidden relative">
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 dark:bg-zinc-100 rounded-lg">
                  <Calculator size={20} />
                </div>
                <h3 className="font-bold">Calculation Results</h3>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase opacity-50">Position Size</p>
                  <p className="text-3xl font-bold tracking-tight">
                    {results ? results.positionSize.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '0.00'}
                  </p>
                  <p className="text-[10px] opacity-50">Units / Lots</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase opacity-50">Risk/Reward</p>
                  <p className={cn(
                    "text-3xl font-bold tracking-tight",
                    results && results.rrRatio >= 2 ? "text-emerald-400 dark:text-emerald-600" : ""
                  )}>
                    1:{results ? results.rrRatio.toFixed(2) : '0.00'}
                  </p>
                  <p className="text-[10px] opacity-50">Ratio</p>
                </div>
              </div>

              <div className="pt-8 border-t border-white/10 dark:border-zinc-100 space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2 text-sm opacity-70">
                    <ShieldAlert size={14} />
                    <span>Risk Amount</span>
                  </div>
                  <span className="font-bold text-rose-400 dark:text-rose-600">
                    -${results ? results.riskAmount.toLocaleString() : '0.00'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2 text-sm opacity-70">
                    <Target size={14} />
                    <span>Potential Reward</span>
                  </div>
                  <span className="font-bold text-emerald-400 dark:text-emerald-600">
                    +${results ? results.potentialReward.toLocaleString() : '0.00'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Decorative background element */}
            <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white/5 dark:bg-zinc-900/5 rounded-full blur-3xl" />
          </div>

          {results && results.rrRatio < 1.5 && (
            <div className="p-4 bg-orange-50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-900/20 rounded-2xl flex items-start gap-3">
              <ShieldAlert size={18} className="text-orange-500 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-orange-700 dark:text-orange-400">Low Risk/Reward Warning</p>
                <p className="text-xs text-orange-600 dark:text-orange-500 mt-1">
                  This trade has a reward ratio below 1.5. Consider if this aligns with your long-term profitability strategy.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
