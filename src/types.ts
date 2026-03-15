import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface AnalysisResult {
  type: 'Chart' | 'Detail';
  symbol: string;
  timeframe?: string;
  direction: 'Long' | 'Short' | 'Buy' | 'Sell';
  entryPrice: number;
  stopLoss?: number;
  takeProfit?: number;
  currentPrice?: number;
  exitPrice?: number;
  rrRatio?: number;
  status?: string;
  confidence: number;
  // Detail specific fields
  lotSize?: number;
  openTime?: string;
  closeTime?: string;
  grossProfit?: number;
  fee?: number;
  swap?: number;
  netProfit?: number;
  pips?: number;
  percentChange?: number;
  rawOcrText?: string;
  reasoning?: string;
  analysisNotes?: string;
}

export interface Trade {
  id: string;
  date: string;
  symbol: string;
  direction: 'Buy' | 'Sell';
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  positionSize: number;
  rValue: number;
  pnl: number;
  pnlPercentage: number;
  strategy: string;
  entryReason: string;
  exitReason: string;
  followedPlan: boolean;
  notes: string;
  createdAt: number;
  // New fields for MT4/MT5
  fee?: number;
  swap?: number;
  openTime?: string;
  closeTime?: string;
  sourceType: 'Chart' | 'Detail';
  image?: string; // Base64 screenshot
}

export const INITIAL_TRADES: Trade[] = [
  {
    id: '1',
    date: '2024-03-10',
    symbol: 'BTC/USDT',
    direction: 'Buy',
    entryPrice: 65000,
    exitPrice: 68000,
    stopLoss: 64000,
    takeProfit: 70000,
    positionSize: 0.1,
    rValue: 3,
    pnl: 300,
    pnlPercentage: 4.6,
    strategy: 'Breakout',
    entryReason: 'Strong volume at resistance',
    exitReason: 'Target reached',
    followedPlan: true,
    notes: 'Good execution.',
    createdAt: Date.now() - 500000,
    sourceType: 'Chart'
  },
  {
    id: '2',
    date: '2024-03-12',
    symbol: 'ETH/USDT',
    direction: 'Sell',
    entryPrice: 3500,
    exitPrice: 3600,
    stopLoss: 3700,
    takeProfit: 3000,
    positionSize: 1,
    rValue: -0.5,
    pnl: -100,
    pnlPercentage: -2.8,
    strategy: 'Mean Reversion',
    entryReason: 'Overbought on RSI',
    exitReason: 'Stop loss hit',
    followedPlan: false,
    notes: 'Entered too early, FOMO.',
    createdAt: Date.now() - 400000,
    sourceType: 'Detail',
    fee: -5.00,
    swap: -1.20,
    openTime: '2024-03-12 10:00',
    closeTime: '2024-03-12 14:30',
  }
];
