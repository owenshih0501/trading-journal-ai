import React, { useMemo } from 'react';
import { 
  TrendingUp, 
  CheckCircle2, 
  BarChart3, 
  LayoutDashboard,
  History,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Zap
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend,
  CartesianGrid,
  AreaChart,
  Area
} from 'recharts';
import { format, startOfWeek, parseISO } from 'date-fns';
import { cn, type Trade } from '../types';

interface DashboardProps {
  trades: Trade[];
}

const StatsCard = ({ title, value, subValue, icon: Icon, trend }: any) => (
  <div className="glass p-6 rounded-3xl flex flex-col gap-3 relative overflow-hidden group">
    <div className="flex justify-between items-start relative z-10">
      <div className="p-2.5 bg-zinc-100 dark:bg-zinc-800 rounded-xl group-hover:scale-110 transition-transform duration-300">
        <Icon size={20} className="text-zinc-600 dark:text-zinc-300" />
      </div>
      {trend && (
        <div className={cn(
          "flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold",
          trend === 'up' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"
        )}>
          {trend === 'up' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {subValue}
        </div>
      )}
    </div>
    <div className="relative z-10">
      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">{title}</p>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
    </div>
    <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-zinc-100 dark:bg-zinc-800/50 rounded-full blur-2xl opacity-50" />
  </div>
);

export default function Dashboard({ trades }: DashboardProps) {
  const stats = useMemo(() => {
    const total = trades.length;
    if (total === 0) return {
      total: 0, winRate: 0, totalPnL: 0, avgProfit: 0, avgLoss: 0,
      profitFactor: 0, avgR: 0, maxWinStreak: 0, maxLossStreak: 0
    };

    const wins = trades.filter(t => t.pnl > 0);
    const losses = trades.filter(t => t.pnl <= 0);
    const totalPnL = trades.reduce((acc, t) => acc + t.pnl, 0);
    const avgProfit = wins.length > 0 ? wins.reduce((acc, t) => acc + t.pnl, 0) / wins.length : 0;
    const avgLoss = losses.length > 0 ? Math.abs(losses.reduce((acc, t) => acc + t.pnl, 0) / losses.length) : 0;
    
    const grossProfit = wins.reduce((acc, t) => acc + t.pnl, 0);
    const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.pnl, 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? Infinity : 0;
    
    const avgR = trades.reduce((acc, t) => acc + (t.rValue || 0), 0) / total;

    let maxWinStreak = 0;
    let maxLossStreak = 0;
    let currentWinStreak = 0;
    let currentLossStreak = 0;

    [...trades].reverse().forEach(t => {
      if (t.pnl > 0) {
        currentWinStreak++;
        currentLossStreak = 0;
        maxWinStreak = Math.max(maxWinStreak, currentWinStreak);
      } else {
        currentLossStreak++;
        currentWinStreak = 0;
        maxLossStreak = Math.max(maxLossStreak, currentLossStreak);
      }
    });

    return {
      total,
      winRate: (wins.length / total) * 100,
      totalPnL,
      avgProfit,
      avgLoss,
      profitFactor,
      avgR,
      maxWinStreak,
      maxLossStreak
    };
  }, [trades]);

  const chartData = useMemo(() => {
    if (trades.length === 0) return { pieData: [], barData: [], areaData: [] };

    const pieData = [
      { name: 'Wins', value: trades.filter(t => t.pnl > 0).length, color: '#10b981' },
      { name: 'Losses', value: trades.filter(t => t.pnl <= 0).length, color: '#f43f5e' },
    ];

    // Weekly PnL
    const weeklyMap: Record<string, number> = {};
    const areaData: any[] = [];
    let runningPnL = 0;

    [...trades].sort((a, b) => a.date.localeCompare(b.date)).forEach(t => {
      try {
        const dateStr = t.date.replace(/\./g, '-');
        const date = parseISO(dateStr);
        if (isNaN(date.getTime())) return;
        
        const weekStart = format(startOfWeek(date), 'MMM dd');
        weeklyMap[weekStart] = (weeklyMap[weekStart] || 0) + t.pnl;
        
        runningPnL += t.pnl;
        areaData.push({
          date: format(date, 'MMM dd'),
          pnl: runningPnL
        });
      } catch (e) {}
    });

    const barData = Object.entries(weeklyMap)
      .map(([name, pnl]) => ({ name, pnl }))
      .slice(-8);

    return { pieData, barData, areaData };
  }, [trades]);

  if (trades.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-400 glass rounded-3xl border-dashed border-2">
        <LayoutDashboard size={48} strokeWidth={1} className="mb-4 opacity-20" />
        <p className="text-sm font-medium">No trading data available yet.</p>
        <p className="text-xs opacity-60 mt-1">Start by adding your first trade in the Journal or Analyzer.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          title="Total PnL" 
          value={`$${stats.totalPnL.toLocaleString(undefined, { minimumFractionDigits: 2 })}`} 
          trend={stats.totalPnL >= 0 ? 'up' : 'down'}
          subValue={`${stats.totalPnL >= 0 ? '+' : ''}${(stats.totalPnL / 100).toFixed(1)}%`}
          icon={TrendingUp} 
        />
        <StatsCard 
          title="Win Rate" 
          value={`${stats.winRate.toFixed(1)}%`} 
          trend={stats.winRate >= 50 ? 'up' : 'down'}
          subValue={`${stats.maxWinStreak} Streak`}
          icon={CheckCircle2} 
        />
        <StatsCard 
          title="Profit Factor" 
          value={stats.profitFactor === Infinity ? '∞' : stats.profitFactor.toFixed(2)} 
          trend={stats.profitFactor >= 1.5 ? 'up' : 'down'}
          subValue="Ratio"
          icon={Zap} 
        />
        <StatsCard 
          title="Avg R-Value" 
          value={stats.avgR.toFixed(2)} 
          trend={stats.avgR >= 1 ? 'up' : 'down'}
          subValue="R/Trade"
          icon={Target} 
        />
      </section>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Equity Curve */}
        <div className="lg:col-span-2 glass p-8 rounded-3xl">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <TrendingUp size={16} className="text-zinc-400" />
              Equity Growth
            </h3>
            <div className="flex items-center gap-4 text-[10px] font-bold uppercase text-zinc-400">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Cumulative PnL</span>
              </div>
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData.areaData}>
                <defs>
                  <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.5} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="pnl" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorPnL)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Win/Loss Pie */}
        <div className="glass p-8 rounded-3xl">
          <h3 className="text-sm font-bold mb-8 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-zinc-400" />
            Win/Loss Ratio
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData.pieData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {chartData.pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="text-center">
              <p className="text-[10px] font-bold text-zinc-400 uppercase">Wins</p>
              <p className="text-lg font-bold text-emerald-500">{trades.filter(t => t.pnl > 0).length}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-zinc-400 uppercase">Losses</p>
              <p className="text-lg font-bold text-rose-500">{trades.filter(t => t.pnl <= 0).length}</p>
            </div>
          </div>
        </div>

        {/* Weekly Performance */}
        <div className="lg:col-span-2 glass p-8 rounded-3xl">
          <h3 className="text-sm font-bold mb-8 flex items-center gap-2">
            <BarChart3 size={16} className="text-zinc-400" />
            Weekly Performance
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData.barData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" opacity={0.5} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#71717a' }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px' }}
                />
                <Bar dataKey="pnl" radius={[6, 6, 0, 0]}>
                  {chartData.barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Stats */}
        <div className="glass p-8 rounded-3xl space-y-6">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Zap size={16} className="text-zinc-400" />
            Performance Metrics
          </h3>
          <div className="space-y-4">
            <MetricRow label="Avg Profit" value={`$${stats.avgProfit.toFixed(2)}`} color="text-emerald-500" />
            <MetricRow label="Avg Loss" value={`-$${stats.avgLoss.toFixed(2)}`} color="text-rose-500" />
            <MetricRow label="Max Win Streak" value={stats.maxWinStreak} />
            <MetricRow label="Max Loss Streak" value={stats.maxLossStreak} />
            <MetricRow label="Total Trades" value={stats.total} />
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricRow({ label, value, color }: { label: string, value: string | number, color?: string }) {
  return (
    <div className="flex justify-between items-center py-3 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
      <span className="text-xs text-zinc-500 font-medium">{label}</span>
      <span className={cn("text-xs font-bold", color || "text-zinc-900 dark:text-white")}>{value}</span>
    </div>
  );
}
