import { describe, expect, it } from "vitest";
import { calculatePositionRisk } from "../calculator";
import { computeAnalytics } from "../analytics";
import { DEFAULT_PROFILE, type Trade } from "../types";

describe("calculatePositionRisk", () => {
  it("menghitung lot XAUUSD Standard sesuai spesifikasi PRD", () => {
    // Saldo $1000, risiko 1% = $10, Entry 2650, SL 2645 (diff $5), TP 2660 (diff $10)
    // Lot = 10 / (5 * 100) = 0.02, R:R = 1 : 2
    const res = calculatePositionRisk({
      balance: 1000,
      riskMode: "percent",
      riskValue: 1,
      instrument: "XAUUSD",
      accountType: "standard",
      distanceMode: "price",
      entryPrice: 2650,
      stopLoss: 2645,
      takeProfit: 2660,
    });

    expect(res.valid).toBe(true);
    expect(res.direction).toBe("BUY");
    expect(res.riskAmount).toBe(10);
    expect(res.lotSize).toBe(0.02);
    expect(res.rrRatio).toBe(2);
    expect(res.potentialProfit).toBe(20);
    expect(res.slPips).toBe(50);
    expect(res.tpPips).toBe(100);
    expect(res.guardrailLevel).toBe("safe");
  });

  it("menghitung lot EURUSD Standard sesuai spesifikasi PRD", () => {
    // Saldo $10000, risiko 1% = $100, Entry 1.1000, SL 1.0980 (20 pips = 0.0020)
    // Lot = 100 / (0.0020 * 100000) = 0.50
    const res = calculatePositionRisk({
      balance: 10_000,
      riskMode: "percent",
      riskValue: 1,
      instrument: "EURUSD",
      accountType: "standard",
      distanceMode: "price",
      entryPrice: 1.1,
      stopLoss: 1.098,
      takeProfit: 1.105,
    });

    expect(res.valid).toBe(true);
    expect(res.lotSize).toBe(0.5);
    expect(res.slPips).toBe(20);
    expect(res.tpPips).toBe(50);
    expect(res.rrRatio).toBe(2.5);
    expect(res.potentialProfit).toBe(250);
  });

  it("menghitung lot USDJPY Standard sesuai rumus pair JPY PRD", () => {
    // Saldo $10000, risiko 1% = $100, Entry 150.00, SL 150.50 (SELL, diff 0.50 = 50 pips)
    // Lot = (100 * 150) / (0.50 * 100000) = 0.30
    const res = calculatePositionRisk({
      balance: 10_000,
      riskMode: "percent",
      riskValue: 1,
      instrument: "USDJPY",
      accountType: "standard",
      distanceMode: "price",
      entryPrice: 150,
      stopLoss: 150.5,
      takeProfit: 149,
    });

    expect(res.valid).toBe(true);
    expect(res.direction).toBe("SELL");
    expect(res.lotSize).toBe(0.3);
    expect(res.slPips).toBe(50);
    expect(res.rrRatio).toBe(2);
  });

  it("menyesuaikan contract size untuk akun Cent (dibagi 100)", () => {
    // Saldo $1000, risiko 1% = $10, XAUUSD Cent (contractSize 100/100 = 1), diff $5 => Lot = 2.00
    const res = calculatePositionRisk({
      balance: 1000,
      riskMode: "percent",
      riskValue: 1,
      instrument: "XAUUSD",
      accountType: "cent",
      distanceMode: "price",
      entryPrice: 2650,
      stopLoss: 2645,
      takeProfit: 2660,
    });

    expect(res.valid).toBe(true);
    expect(res.lotSize).toBe(2);
  });

  it("mendukung mode input Jarak Pips dan mode risiko Nominal ($)", () => {
    const res = calculatePositionRisk({
      balance: 2000,
      riskMode: "amount",
      riskValue: 50, // 2.5% -> warning
      instrument: "EURUSD",
      accountType: "standard",
      distanceMode: "pips",
      direction: "BUY",
      slPips: 25,
      tpPips: 75,
    });

    expect(res.valid).toBe(true);
    expect(res.riskPct).toBe(2.5);
    expect(res.lotSize).toBe(0.2);
    expect(res.rrRatio).toBe(3);
    expect(res.guardrailLevel).toBe("warning");
  });

  it("menampilkan guardrail bahaya saat risiko > 3% atau melampaui sisa daily drawdown", () => {
    const overRisk = calculatePositionRisk({
      balance: 1000,
      riskMode: "percent",
      riskValue: 3.5,
      instrument: "XAUUSD",
      accountType: "standard",
      distanceMode: "pips",
      slPips: 50,
      tpPips: 100,
    });
    expect(overRisk.guardrailLevel).toBe("danger");

    const ddBreach = calculatePositionRisk({
      balance: 1000,
      riskMode: "percent",
      riskValue: 1.5, // $15
      instrument: "XAUUSD",
      accountType: "standard",
      distanceMode: "pips",
      slPips: 50,
      tpPips: 100,
      dailyDrawdownRemaining: 10,
    });
    expect(ddBreach.guardrailLevel).toBe("danger");
    expect(ddBreach.exceedsDailyDrawdown).toBe(true);
  });

  it("menolak input ketika SL sama dengan Entry", () => {
    const res = calculatePositionRisk({
      balance: 1000,
      riskMode: "percent",
      riskValue: 1,
      instrument: "XAUUSD",
      accountType: "standard",
      distanceMode: "price",
      entryPrice: 2650,
      stopLoss: 2650,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toBeTruthy();
  });
});

describe("computeAnalytics", () => {
  it("menghitung Win Rate, Profit Factor, Equity Curve, dan Daily Drawdown", () => {
    const now = new Date("2026-11-26T10:00:00.000Z");
    const sampleTrades: Trade[] = [
      {
        id: "1",
        user_id: "u1",
        instrument: "XAUUSD",
        direction: "BUY",
        entry_price: 2650,
        stop_loss: 2645,
        take_profit: 2660,
        lot_size: 0.02,
        risk_amount: 10,
        rr_ratio: 2,
        status: "win",
        pnl_amount: 20,
        session: "london",
        news_tag: "none",
        emotion_tag: "disciplined",
        notes: "",
        chart_image_url: null,
        traded_at: "2026-11-25T09:00:00.000Z",
        created_at: "2026-11-25T09:00:00.000Z",
      },
      {
        id: "2",
        user_id: "u1",
        instrument: "EURUSD",
        direction: "SELL",
        entry_price: 1.1,
        stop_loss: 1.102,
        take_profit: 1.096,
        lot_size: 0.05,
        risk_amount: 10,
        rr_ratio: 2,
        status: "loss",
        pnl_amount: -10,
        session: "new_york",
        news_tag: "cpi",
        emotion_tag: "fomo",
        notes: "",
        chart_image_url: null,
        traded_at: "2026-11-26T08:00:00.000Z",
        created_at: "2026-11-26T08:00:00.000Z",
      },
    ];

    const summary = computeAnalytics(sampleTrades, DEFAULT_PROFILE, now);
    expect(summary.closedTrades).toBe(2);
    expect(summary.winRate).toBe(50);
    expect(summary.netPnl).toBe(10);
    expect(summary.profitFactor).toBe(2);
    expect(summary.todayLoss).toBe(10);
    expect(summary.maxDailyLossAmount).toBe(30);
    expect(summary.dailyDrawdownRemaining).toBe(20);
    expect(summary.equityCurve).toHaveLength(3);
    expect(summary.equityCurve[2].balance).toBe(1010);
  });
});
