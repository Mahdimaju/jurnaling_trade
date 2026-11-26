import {
  NEWS_OPTIONS,
  SESSION_OPTIONS,
  type Trade,
  type TradingProfile,
} from "./types";

export interface EquityPoint {
  index: number;
  label: string;
  balance: number;
  pnl: number;
  instrument: string;
}

export interface GroupPerformance {
  key: string;
  label: string;
  pnl: number;
  trades: number;
}

export interface AnalyticsSummary {
  totalTrades: number;
  closedTrades: number;
  winCount: number;
  lossCount: number;
  breakevenCount: number;
  winRate: number;
  netPnl: number;
  netPnlPct: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
  avgRR: number;
  currentBalance: number;
  todayLoss: number;
  maxDailyLossAmount: number;
  dailyDrawdownUsedPct: number;
  dailyDrawdownRemaining: number;
  equityCurve: EquityPoint[];
  bySession: GroupPerformance[];
  byNews: GroupPerformance[];
}

function isSameLocalDay(isoDate: string, reference: Date): boolean {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return false;
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeAnalytics(
  trades: Trade[],
  profile: TradingProfile,
  now: Date = new Date()
): AnalyticsSummary {
  const initialBalance = profile.initial_balance > 0 ? profile.initial_balance : 1000;
  const maxDailyLossAmount = round2(
    initialBalance * (profile.max_daily_loss_pct / 100)
  );

  const closed = trades
    .filter(
      (t) =>
        (t.status === "win" || t.status === "loss" || t.status === "breakeven") &&
        t.pnl_amount !== null
    )
    .sort(
      (a, b) => new Date(a.traded_at).getTime() - new Date(b.traded_at).getTime()
    );

  let winCount = 0;
  let lossCount = 0;
  let breakevenCount = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let rrSum = 0;
  let rrCount = 0;
  let todayLoss = 0;

  let runningBalance = initialBalance;
  const equityCurve: EquityPoint[] = [
    {
      index: 0,
      label: "Awal",
      balance: round2(initialBalance),
      pnl: 0,
      instrument: "Modal Awal",
    },
  ];

  const sessionMap = new Map<string, { pnl: number; trades: number }>();
  const newsMap = new Map<string, { pnl: number; trades: number }>();

  for (const trade of closed) {
    const pnl = Number(trade.pnl_amount ?? 0);
    if (trade.status === "win") winCount += 1;
    else if (trade.status === "loss") lossCount += 1;
    else breakevenCount += 1;

    if (pnl > 0) grossProfit += pnl;
    if (pnl < 0) {
      grossLoss += Math.abs(pnl);
      if (isSameLocalDay(trade.traded_at, now)) {
        todayLoss += Math.abs(pnl);
      }
    }

    if (trade.rr_ratio > 0) {
      rrSum += trade.rr_ratio;
      rrCount += 1;
    }

    runningBalance += pnl;
    const d = new Date(trade.traded_at);
    const label = Number.isNaN(d.getTime())
      ? `#${equityCurve.length}`
      : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

    equityCurve.push({
      index: equityCurve.length,
      label,
      balance: round2(runningBalance),
      pnl: round2(pnl),
      instrument: trade.instrument,
    });

    const curS = sessionMap.get(trade.session) ?? { pnl: 0, trades: 0 };
    sessionMap.set(trade.session, {
      pnl: curS.pnl + pnl,
      trades: curS.trades + 1,
    });

    const curN = newsMap.get(trade.news_tag) ?? { pnl: 0, trades: 0 };
    newsMap.set(trade.news_tag, {
      pnl: curN.pnl + pnl,
      trades: curN.trades + 1,
    });
  }

  const netPnl = round2(grossProfit - grossLoss);
  const netPnlPct = round2((netPnl / initialBalance) * 100);
  const winRate =
    closed.length > 0 ? round2((winCount / closed.length) * 100) : 0;
  const profitFactor =
    grossLoss > 0
      ? round2(grossProfit / grossLoss)
      : grossProfit > 0
        ? null
        : 0;
  const avgRR = rrCount > 0 ? round2(rrSum / rrCount) : 0;
  const dailyDrawdownUsedPct =
    maxDailyLossAmount > 0 ? round2((todayLoss / maxDailyLossAmount) * 100) : 0;
  const dailyDrawdownRemaining = round2(
    Math.max(0, maxDailyLossAmount - todayLoss)
  );

  const bySession: GroupPerformance[] = SESSION_OPTIONS.map((opt) => {
    const entry = sessionMap.get(opt.value) ?? { pnl: 0, trades: 0 };
    return {
      key: opt.value,
      label: opt.label,
      pnl: round2(entry.pnl),
      trades: entry.trades,
    };
  });

  const byNews: GroupPerformance[] = NEWS_OPTIONS.map((opt) => {
    const entry = newsMap.get(opt.value) ?? { pnl: 0, trades: 0 };
    return {
      key: opt.value,
      label: opt.label,
      pnl: round2(entry.pnl),
      trades: entry.trades,
    };
  });

  return {
    totalTrades: trades.length,
    closedTrades: closed.length,
    winCount,
    lossCount,
    breakevenCount,
    winRate,
    netPnl,
    netPnlPct,
    grossProfit: round2(grossProfit),
    grossLoss: round2(grossLoss),
    profitFactor,
    avgRR,
    currentBalance: round2(runningBalance),
    todayLoss: round2(todayLoss),
    maxDailyLossAmount,
    dailyDrawdownUsedPct,
    dailyDrawdownRemaining,
    equityCurve,
    bySession,
    byNews,
  };
}
