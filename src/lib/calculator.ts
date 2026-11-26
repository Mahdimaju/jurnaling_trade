import type { AccountType, PresetInstrumentId, TradeDirection } from "./types";

export interface InstrumentSpec {
  id: PresetInstrumentId;
  symbol: string;
  contractSize: number;
  pipSize: number;
  quoteCurrency: "USD" | "JPY";
  decimals: number;
}

export const INSTRUMENT_PRESETS: Record<PresetInstrumentId, InstrumentSpec> = {
  XAUUSD: {
    id: "XAUUSD",
    symbol: "XAUUSD",
    contractSize: 100,
    pipSize: 0.1,
    quoteCurrency: "USD",
    decimals: 2,
  },
  EURUSD: {
    id: "EURUSD",
    symbol: "EURUSD",
    contractSize: 100_000,
    pipSize: 0.0001,
    quoteCurrency: "USD",
    decimals: 5,
  },
  GBPUSD: {
    id: "GBPUSD",
    symbol: "GBPUSD",
    contractSize: 100_000,
    pipSize: 0.0001,
    quoteCurrency: "USD",
    decimals: 5,
  },
  USDJPY: {
    id: "USDJPY",
    symbol: "USDJPY",
    contractSize: 100_000,
    pipSize: 0.01,
    quoteCurrency: "JPY",
    decimals: 3,
  },
  CUSTOM: {
    id: "CUSTOM",
    symbol: "CUSTOM",
    contractSize: 100_000,
    pipSize: 0.0001,
    quoteCurrency: "USD",
    decimals: 5,
  },
};

export type RiskMode = "percent" | "amount";
export type DistanceMode = "price" | "pips";
export type GuardrailLevel = "safe" | "warning" | "danger";

export interface RiskCalculationInput {
  balance: number;
  riskMode: RiskMode;
  riskValue: number;
  instrument: PresetInstrumentId;
  customSymbol?: string;
  customContractSize?: number;
  customPipSize?: number;
  accountType: AccountType;
  distanceMode: DistanceMode;
  direction?: TradeDirection;
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  slPips?: number;
  tpPips?: number;
  dailyDrawdownRemaining?: number | null;
}

export interface RiskCalculationOutput {
  valid: boolean;
  error: string | null;
  symbol: string;
  direction: TradeDirection;
  lotSize: number;
  riskAmount: number;
  riskPct: number;
  potentialProfit: number;
  slPips: number;
  tpPips: number;
  rrRatio: number;
  effectiveEntry: number;
  effectiveSl: number;
  effectiveTp: number | null;
  guardrailLevel: GuardrailLevel;
  guardrailMessage: string;
  exceedsDailyDrawdown: boolean;
}

export function parseDecimal(raw: string): number {
  const normalized = raw.trim().replace(",", ".");
  if (normalized === "") return Number.NaN;
  return Number(normalized);
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculatePositionRisk(
  input: RiskCalculationInput
): RiskCalculationOutput {
  const spec = INSTRUMENT_PRESETS[input.instrument];
  const symbol =
    input.instrument === "CUSTOM"
      ? (input.customSymbol?.trim().toUpperCase() || "CUSTOM")
      : spec.symbol;

  const baseContractSize =
    input.instrument === "CUSTOM"
      ? input.customContractSize ?? 100_000
      : spec.contractSize;
  const pipSize =
    input.instrument === "CUSTOM" ? input.customPipSize ?? 0.0001 : spec.pipSize;

  // Akun Cent membagi contract size standar dengan 100 (PRD Bagian 5.2)
  const effectiveContractSize =
    input.accountType === "cent" ? baseContractSize / 100 : baseContractSize;

  const emptyResult = (error: string): RiskCalculationOutput => ({
    valid: false,
    error,
    symbol,
    direction: input.direction ?? "BUY",
    lotSize: 0,
    riskAmount: 0,
    riskPct: 0,
    potentialProfit: 0,
    slPips: 0,
    tpPips: 0,
    rrRatio: 0,
    effectiveEntry: 0,
    effectiveSl: 0,
    effectiveTp: null,
    guardrailLevel: "safe",
    guardrailMessage: "Isi parameter valid untuk melihat status risiko",
    exceedsDailyDrawdown: false,
  });

  if (!Number.isFinite(input.balance) || input.balance <= 0) {
    return emptyResult("Saldo akun harus lebih besar dari 0.");
  }
  if (!Number.isFinite(input.riskValue) || input.riskValue <= 0) {
    return emptyResult("Nilai risiko harus lebih besar dari 0.");
  }
  if (!Number.isFinite(effectiveContractSize) || effectiveContractSize <= 0) {
    return emptyResult("Contract size harus lebih besar dari 0.");
  }
  if (!Number.isFinite(pipSize) || pipSize <= 0) {
    return emptyResult("Ukuran pip harus lebih besar dari 0.");
  }

  const riskAmount =
    input.riskMode === "percent"
      ? input.balance * (input.riskValue / 100)
      : input.riskValue;
  const riskPct =
    input.riskMode === "percent"
      ? input.riskValue
      : (riskAmount / input.balance) * 100;

  let slDiff = 0;
  let tpDiff = 0;
  let effectiveEntry = 0;
  let effectiveSl = 0;
  let effectiveTp: number | null = null;
  let direction: TradeDirection = input.direction ?? "BUY";

  if (input.distanceMode === "price") {
    const entry = input.entryPrice ?? Number.NaN;
    const sl = input.stopLoss ?? Number.NaN;
    const tp = input.takeProfit;

    if (!Number.isFinite(entry) || entry <= 0) {
      return emptyResult("Masukkan harga Entry yang valid.");
    }
    if (!Number.isFinite(sl) || sl <= 0) {
      return emptyResult("Masukkan harga Stop Loss yang valid.");
    }
    slDiff = Math.abs(entry - sl);
    if (slDiff === 0) {
      return emptyResult("Harga Stop Loss tidak boleh sama dengan Entry.");
    }

    direction = sl < entry ? "BUY" : "SELL";
    effectiveEntry = entry;
    effectiveSl = sl;

    if (tp !== undefined && Number.isFinite(tp) && tp > 0) {
      tpDiff = Math.abs(tp - entry);
      effectiveTp = tp;
    }
  } else {
    const slPips = input.slPips ?? Number.NaN;
    const tpPips = input.tpPips;

    if (!Number.isFinite(slPips) || slPips <= 0) {
      return emptyResult("Jarak Stop Loss (pips) harus lebih besar dari 0.");
    }

    slDiff = slPips * pipSize;
    effectiveEntry =
      input.entryPrice && Number.isFinite(input.entryPrice) && input.entryPrice > 0
        ? input.entryPrice
        : spec.quoteCurrency === "JPY"
          ? 150
          : 0;

    if (spec.quoteCurrency === "JPY" && effectiveEntry <= 0) {
      return emptyResult("Pair USDJPY membutuhkan harga Entry untuk konversi JPY.");
    }

    if (effectiveEntry > 0) {
      effectiveSl =
        direction === "BUY"
          ? roundTo(effectiveEntry - slDiff, spec.decimals)
          : roundTo(effectiveEntry + slDiff, spec.decimals);
    }

    if (tpPips !== undefined && Number.isFinite(tpPips) && tpPips > 0) {
      tpDiff = tpPips * pipSize;
      if (effectiveEntry > 0) {
        effectiveTp =
          direction === "BUY"
            ? roundTo(effectiveEntry + tpDiff, spec.decimals)
            : roundTo(effectiveEntry - tpDiff, spec.decimals);
      }
    }
  }

  // PRD Bagian 5: Rumus USD/JPY vs Pair kuotasi USD (XAUUSD, EURUSD, GBPUSD)
  const rawLot =
    spec.quoteCurrency === "JPY"
      ? (riskAmount * effectiveEntry) / (slDiff * effectiveContractSize)
      : riskAmount / (slDiff * effectiveContractSize);

  const slPipsOut = slDiff / pipSize;
  const tpPipsOut = tpDiff / pipSize;
  const rrRatio = tpDiff > 0 ? tpDiff / slDiff : 0;
  const potentialProfit = rrRatio > 0 ? riskAmount * rrRatio : 0;

  const exceedsDailyDrawdown =
    input.dailyDrawdownRemaining !== undefined &&
    input.dailyDrawdownRemaining !== null &&
    riskAmount > Math.max(0, input.dailyDrawdownRemaining);

  let guardrailLevel: GuardrailLevel = "safe";
  let guardrailMessage = "Risiko dalam batas aman (< 2%)";

  if (exceedsDailyDrawdown) {
    guardrailLevel = "danger";
    guardrailMessage = "Melebihi sisa batas rugi harian hari ini";
  } else if (riskPct > 3) {
    guardrailLevel = "danger";
    guardrailMessage = "Over-risk: risiko melebihi 3% dari saldo";
  } else if (riskPct >= 2) {
    guardrailLevel = "warning";
    guardrailMessage = "Waspada: risiko berada di kisaran 2% sampai 3%";
  }

  return {
    valid: true,
    error: null,
    symbol,
    direction,
    lotSize: roundTo(rawLot, 2),
    riskAmount: roundTo(riskAmount, 2),
    riskPct: roundTo(riskPct, 2),
    potentialProfit: roundTo(potentialProfit, 2),
    slPips: roundTo(slPipsOut, 1),
    tpPips: roundTo(tpPipsOut, 1),
    rrRatio: roundTo(rrRatio, 2),
    effectiveEntry: roundTo(effectiveEntry, spec.decimals),
    effectiveSl: roundTo(effectiveSl, spec.decimals),
    effectiveTp: effectiveTp !== null ? roundTo(effectiveTp, spec.decimals) : null,
    guardrailLevel,
    guardrailMessage,
    exceedsDailyDrawdown,
  };
}
