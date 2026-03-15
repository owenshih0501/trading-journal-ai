import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  TrendingUp, 
  Download, 
  Moon, 
  Sun, 
  XCircle,
  Camera,
  Calculator
} from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { cn, type Trade, INITIAL_TRADES } from './types';
import Analyzer from './components/Analyzer';
import Dashboard from './components/Dashboard';
import Journal from './components/Journal';
import RiskCalculator from './components/RiskCalculator';

// --- Main App ---

export default function App() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [view, setView] = useState<'dashboard' | 'journal' | 'analyzer' | 'calculator'>('dashboard');

  // Form State
  const [formData, setFormData] = useState<Partial<Trade>>({
    date: format(new Date(), 'yyyy-MM-dd'),
    direction: 'Buy',
    followedPlan: true,
  });

  // Load data
  useEffect(() => {
    const savedTrades = localStorage.getItem('trading_journal_trades');
    if (savedTrades) {
      setTrades(JSON.parse(savedTrades));
    } else {
      setTrades(INITIAL_TRADES);
    }

    const savedTheme = localStorage.getItem('trading_journal_theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem('trading_journal_trades', JSON.stringify(trades));
  }, [trades]);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('trading_journal_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('trading_journal_theme', 'light');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    let val: any = value;
    
    if (type === 'number') val = parseFloat(value) || 0;
    if (name === 'followedPlan') val = value === 'true';

    setFormData(prev => ({ ...prev, [name]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Calculate gross PnL from price difference
    const grossPnl = (formData.exitPrice! - formData.entryPrice!) * (formData.direction === 'Buy' ? 1 : -1) * formData.positionSize!;
    
    // Add fee and swap if they exist (usually negative values for costs)
    const fee = Number(formData.fee) || 0;
    const swap = Number(formData.swap) || 0;
    
    // If PnL is manually entered or from MT4, we might want to keep it.
    // But usually we calculate it based on exit/entry/size + costs.
    const pnl = (formData.pnl !== undefined && formData.pnl !== 0 && editingTrade) 
      ? formData.pnl 
      : grossPnl + fee + swap;
      
    const pnlPercentage = (grossPnl / (formData.entryPrice! * formData.positionSize!)) * 100;

    const newTrade: Trade = {
      ...formData as Trade,
      id: editingTrade ? editingTrade.id : Math.random().toString(36).substr(2, 9),
      pnl,
      pnlPercentage: isNaN(pnlPercentage) ? 0 : pnlPercentage,
      createdAt: editingTrade ? editingTrade.createdAt : Date.now(),
      sourceType: formData.sourceType || 'Chart',
      fee,
      swap,
    };

    if (editingTrade) {
      setTrades(prev => prev.map(t => t.id === editingTrade.id ? newTrade : t));
    } else {
      setTrades(prev => [newTrade, ...prev]);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      date: format(new Date(), 'yyyy-MM-dd'),
      direction: 'Buy',
      followedPlan: true,
      sourceType: 'Chart',
      fee: 0,
      swap: 0,
      openTime: '',
      closeTime: '',
    });
    setEditingTrade(null);
    setIsFormOpen(false);
  };

  const deleteTrade = (id: string) => {
    if (window.confirm('Are you sure you want to delete this trade?')) {
      setTrades(prev => prev.filter(t => t.id !== id));
    }
  };

  const editTrade = (trade: Trade) => {
    setEditingTrade(trade);
    setFormData(trade);
    setIsFormOpen(true);
  };

  const handleSaveFromAnalyzer = (analyzedTrade: Partial<Trade>) => {
    // If PnL is already provided (e.g. from MT4/MT5 detail), use it. Otherwise calculate.
    let pnl = analyzedTrade.pnl;
    if (pnl === undefined || pnl === 0) {
      pnl = (analyzedTrade.exitPrice! - analyzedTrade.entryPrice!) * (analyzedTrade.direction === 'Buy' ? 1 : -1) * (analyzedTrade.positionSize || 0);
    }
    
    const pnlPercentage = ((analyzedTrade.exitPrice! - analyzedTrade.entryPrice!) / analyzedTrade.entryPrice!) * 100 * (analyzedTrade.direction === 'Buy' ? 1 : -1);

    const newTrade: Trade = {
      ...analyzedTrade as Trade,
      id: Math.random().toString(36).substr(2, 9),
      pnl: pnl || 0,
      pnlPercentage: pnlPercentage || 0,
      createdAt: Date.now(),
      entryReason: analyzedTrade.entryReason || '',
      exitReason: analyzedTrade.exitReason || '',
      notes: analyzedTrade.notes || '',
      strategy: analyzedTrade.strategy || 'AI Analyzed',
      rValue: analyzedTrade.rValue || 0,
      positionSize: analyzedTrade.positionSize || 0,
      stopLoss: analyzedTrade.stopLoss || 0,
      takeProfit: analyzedTrade.takeProfit || 0,
      sourceType: analyzedTrade.sourceType || 'Chart',
    };

    setTrades(prev => [newTrade, ...prev]);
    setView('journal');
  };

  const exportCSV = () => {
    const headers = ['Date', 'Symbol', 'Direction', 'Entry', 'Exit', 'PnL', 'PnL%', 'R', 'Strategy', 'Plan Followed'];
    const rows = trades.map(t => [
      t.date,
      t.symbol,
      t.direction,
      t.entryPrice,
      t.exitPrice,
      t.pnl.toFixed(2),
      t.pnlPercentage.toFixed(2),
      t.rValue,
      t.strategy,
      t.followedPlan ? 'Yes' : 'No'
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `trading_journal_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 glass border-b-0 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-zinc-900 dark:bg-white rounded-xl flex items-center justify-center">
              <TrendingUp className="text-white dark:text-zinc-900" size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-none">Trading Journal</h1>
              <p className="text-xs text-zinc-500 mt-1">Record every trade, review every mistake</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <nav className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl mr-2 sm:mr-4">
              <button 
                onClick={() => setView('dashboard')}
                className={cn(
                  "px-3 sm:px-4 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold transition-all",
                  view === 'dashboard' ? "bg-white dark:bg-zinc-700 shadow-sm" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                )}
              >
                Dashboard
              </button>
              <button 
                onClick={() => setView('journal')}
                className={cn(
                  "px-3 sm:px-4 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold transition-all",
                  view === 'journal' ? "bg-white dark:bg-zinc-700 shadow-sm" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                )}
              >
                Journal
              </button>
              <button 
                onClick={() => setView('analyzer')}
                className={cn(
                  "px-3 sm:px-4 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-2",
                  view === 'analyzer' ? "bg-white dark:bg-zinc-700 shadow-sm" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                )}
              >
                <Camera size={12} className="sm:size-[14px]" />
                <span className="hidden sm:inline">Analyzer</span>
                <span className="sm:hidden">AI</span>
              </button>
              <button 
                onClick={() => setView('calculator')}
                className={cn(
                  "px-3 sm:px-4 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-2",
                  view === 'calculator' ? "bg-white dark:bg-zinc-700 shadow-sm" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                )}
              >
                <Calculator size={12} className="sm:size-[14px]" />
                <span className="hidden sm:inline">Risk Calc</span>
                <span className="sm:hidden">Calc</span>
              </button>
            </nav>

            <button 
              onClick={exportCSV}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors text-zinc-600 dark:text-zinc-400"
              title="Export CSV"
            >
              <Download size={20} />
            </button>
            <button 
              onClick={toggleTheme}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors text-zinc-600 dark:text-zinc-400"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={() => setIsFormOpen(true)}
              className="ml-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">New Trade</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8">
        {view === 'dashboard' && <Dashboard trades={trades} />}
        {view === 'journal' && <Journal trades={trades} onEdit={editTrade} onDelete={deleteTrade} />}
        {view === 'analyzer' && <Analyzer onSave={handleSaveFromAnalyzer} />}
        {view === 'calculator' && <RiskCalculator />}
      </main>

      {/* Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetForm}
              className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl glass rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="text-lg font-bold">{editingTrade ? 'Edit Trade' : 'New Trade Entry'}</h2>
                <button onClick={resetForm} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors">
                  <XCircle size={20} className="text-zinc-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Date</label>
                      <input 
                        type="date" name="date" required
                        value={formData.date} onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Symbol</label>
                      <input 
                        type="text" name="symbol" placeholder="e.g. BTC/USDT" required
                        value={formData.symbol} onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Side</label>
                        <select 
                          name="direction" value={formData.direction} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        >
                          <option value="Buy">Buy</option>
                          <option value="Sell">Sell</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Source</label>
                        <select 
                          name="sourceType" value={formData.sourceType || 'Chart'} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        >
                          <option value="Chart">TradingView Chart</option>
                          <option value="Detail">MT4/MT5 Detail</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Strategy</label>
                      <input 
                        type="text" name="strategy" placeholder="e.g. Breakout"
                        value={formData.strategy || ''} onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                      />
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Entry Price</label>
                        <input 
                          type="number" name="entryPrice" step="any" required
                          value={formData.entryPrice || ''} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Exit Price</label>
                        <input 
                          type="number" name="exitPrice" step="any" required
                          value={formData.exitPrice || ''} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Stop Loss</label>
                        <input 
                          type="number" name="stopLoss" step="any"
                          value={formData.stopLoss || ''} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Take Profit</label>
                        <input 
                          type="number" name="takeProfit" step="any"
                          value={formData.takeProfit || ''} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Size / Qty</label>
                        <input 
                          type="number" name="positionSize" step="any" required
                          value={formData.positionSize || ''} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">R-Value</label>
                        <input 
                          type="number" name="rValue" step="0.1"
                          value={formData.rValue || ''} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                        />
                      </div>
                    </div>

                    {formData.sourceType === 'Detail' && (
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Fee</label>
                          <input 
                            type="number" name="fee" step="any"
                            value={formData.fee || ''} onChange={handleInputChange}
                            className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Swap</label>
                          <input 
                            type="number" name="swap" step="any"
                            value={formData.swap || ''} onChange={handleInputChange}
                            className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Reasons & Notes */}
                  <div className="sm:col-span-2 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Entry Reason</label>
                        <textarea 
                          name="entryReason" rows={2}
                          value={formData.entryReason} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all resize-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Exit Reason</label>
                        <textarea 
                          name="exitReason" rows={2}
                          value={formData.exitReason} onChange={handleInputChange}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all resize-none"
                        />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-2xl">
                      <label className="text-xs font-bold uppercase text-zinc-500">Followed Plan?</label>
                      <div className="flex gap-2">
                        <button 
                          type="button"
                          onClick={() => setFormData(p => ({ ...p, followedPlan: true }))}
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                            formData.followedPlan ? "bg-success text-white" : "bg-zinc-200 dark:bg-zinc-700 text-zinc-500"
                          )}
                        >
                          YES
                        </button>
                        <button 
                          type="button"
                          onClick={() => setFormData(p => ({ ...p, followedPlan: false }))}
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                            !formData.followedPlan ? "bg-danger text-white" : "bg-zinc-200 dark:bg-zinc-700 text-zinc-500"
                          )}
                        >
                          NO
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1.5">Post-Trade Notes</label>
                      <textarea 
                        name="notes" rows={3}
                        value={formData.notes} onChange={handleInputChange}
                        className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 rounded-xl border-none outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 transition-all resize-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button 
                    type="submit"
                    className="flex-1 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 py-3 rounded-2xl font-bold hover:opacity-90 transition-opacity"
                  >
                    {editingTrade ? 'Update Trade' : 'Add Trade'}
                  </button>
                  <button 
                    type="button"
                    onClick={resetForm}
                    className="px-6 py-3 bg-zinc-100 dark:hover:bg-zinc-800 rounded-2xl font-bold text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="mt-20 py-10 border-t border-zinc-100 dark:border-zinc-800 text-center">
        <p className="text-xs text-zinc-400">Trading Journal &copy; 2024. Record every trade, review every mistake.</p>
      </footer>
    </div>
  );
}
