"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Send,
} from "lucide-react";
import {
  calculatePositionRisk,
  INSTRUMENT_PRESETS,
  parseDecimal,
  type DistanceMode,
  type RiskMode,
} from "@/lib/calculator";
import { computeAnalytics } from "@/lib/analytics";
import { loadProfile, loadTrades, saveCalcDraft } from "@/lib/store";
import {
  DEFAULT_PROFILE,
  type AccountType,
  type PresetInstrumentId,
  type TradeDirection,
  type TradingProfile,
} from "@/lib/types";

const PRESET_LIST: PresetInstrumentId[] = [
  "XAUUSD",
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "CUSTOM",
];

const DEFAULT_SAMPLE_BY_PAIR: Record<
  PresetInstrumentId,
  { entry: string; sl: string; tp: string; slPips: string; tpPips: string }
> = {
  XAUUSD: { entry: "2650.00", sl: "2645.00", tp: "2660.00", slPips: "50", tpPips: "100" },
  EURUSD: { entry: "1.08500", sl: "1.08300", tp: "1.08900", slPips: "20", tpPips: "40" },
  GBPUSD: { entry: "1.26500", sl: "1.26250", tp: "1.27000", slPips: "25", tpPips: "50" },
  USDJPY: { entry: "152.500", sl: "152.000", tp: "153.500", slPips: "50", tpPips: "100" },
  CUSTOM: { entry: "100.00", sl: "99.00", tp: "102.00", slPips: "100", tpPips: "200" },
};

export function CalculatorView() {
  const router = useRouter();
  const [profile, setProfile] = useState<TradingProfile>(DEFAULT_PROFILE);
  const [dailyRemaining, setDailyRemaining] = useState<number | null>(null);

  const [instrument, setInstrument] = useState<PresetInstrumentId>("XAUUSD");
  const [customSymbol, setCustomSymbol] = useState("US30");
  const [customContractSize, setCustomContractSize] = useState("100");
  const [customPipSize, setCustomPipSize] = useState("0.1");

  const [accountType, setAccountType] = useState<AccountType>("standard");
  const [balanceStr, setBalanceStr] = useState(
    String(DEFAULT_PROFILE.initial_balance)
  );
  const [riskMode, setRiskMode] = useState<RiskMode>("percent");
  const [riskValueStr, setRiskValueStr] = useState(
    String(DEFAULT_PROFILE.default_risk_pct)
  );

  const [distanceMode, setDistanceMode] = useState<DistanceMode>("price");
  const [direction, setDirection] = useState<TradeDirection>("BUY");
  const [entryStr, setEntryStr] = useState(DEFAULT_SAMPLE_BY_PAIR.XAUUSD.entry);
  const [slStr, setSlStr] = useState(DEFAULT_SAMPLE_BY_PAIR.XAUUSD.sl);
  const [tpStr, setTpStr] = useState(DEFAULT_SAMPLE_BY_PAIR.XAUUSD.tp);
  const [slPipsStr, setSlPipsStr] = useState(DEFAULT_SAMPLE_BY_PAIR.XAUUSD.slPips);
  const [tpPipsStr, setTpPipsStr] = useState(DEFAULT_SAMPLE_BY_PAIR.XAUUSD.tpPips);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadProfile(), loadTrades()])
      .then(([loadedProfile, loadedTrades]) => {
        if (!mounted) return;
        setProfile(loadedProfile);
        setAccountType(loadedProfile.account_type);
        setBalanceStr(String(loadedProfile.initial_balance));
        setRiskValueStr(String(loadedProfile.default_risk_pct));
        const analytics = computeAnalytics(loadedTrades, loadedProfile);
        setDailyRemaining(analytics.dailyDrawdownRemaining);
      })
      .catch(() => {
        // Tetap gunakan default profil saat gagal memuat
      });
    return () => {
      mounted = false;
    };
  }, []);

  function handleSelectInstrument(next: PresetInstrumentId) {
    setInstrument(next);
    const defaults = DEFAULT_SAMPLE_BY_PAIR[next];
    setEntryStr(defaults.entry);
    setSlStr(defaults.sl);
    setTpStr(defaults.tp);
    setSlPipsStr(defaults.slPips);
    setTpPipsStr(defaults.tpPips);
  }

  const result = useMemo(() => {
    return calculatePositionRisk({
      balance: parseDecimal(balanceStr),
      riskMode,
      riskValue: parseDecimal(riskValueStr),
      instrument,
      customSymbol,
      customContractSize: parseDecimal(customContractSize),
      customPipSize: parseDecimal(customPipSize),
      accountType,
      distanceMode,
      direction,
      entryPrice: parseDecimal(entryStr),
      stopLoss: parseDecimal(slStr),
      takeProfit: tpStr.trim() ? parseDecimal(tpStr) : undefined,
      slPips: parseDecimal(slPipsStr),
      tpPips: tpPipsStr.trim() ? parseDecimal(tpPipsStr) : undefined,
      dailyDrawdownRemaining: dailyRemaining,
    });
  }, [
    balanceStr,
    riskMode,
    riskValueStr,
    instrument,
    customSymbol,
    customContractSize,
    customPipSize,
    accountType,
    distanceMode,
    direction,
    entryStr,
    slStr,
    tpStr,
    slPipsStr,
    tpPipsStr,
    dailyRemaining,
  ]);

  async function handleCopyLot() {
    if (!result.valid) return;
    try {
      await navigator.clipboard.writeText(result.lotSize.toFixed(2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function handleSendToJournal() {
    if (!result.valid) return;
    saveCalcDraft({
      instrument: result.symbol,
      direction: result.direction,
      entry_price: result.effectiveEntry,
      stop_loss: result.effectiveSl,
      take_profit: result.effectiveTp,
      lot_size: result.lotSize,
      risk_amount: result.riskAmount,
      rr_ratio: result.rrRatio,
    });
    router.push("/journal?new=1");
  }

  const unitLabel = accountType === "cent" ? "USC" : "$";
  const maxDailyAmt = (
    profile.initial_balance *
    (profile.max_daily_loss_pct / 100)
  ).toFixed(2);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(1.25rem,2vw,1.5rem)] font-semibold leading-tight text-[#F0F4F8]">
            Kalkulator Risiko & Ukuran Lot
          </h1>
          <p className="mt-1 text-sm text-[#9AA7B8]">
            Hitung lot akurat sebelum eksekusi dan kirim langsung ke jurnal harian.
          </p>
        </div>
        {dailyRemaining !== null && (
          <div className="rounded-[6px] border border-[#2A3340] bg-[#171C23] px-3 py-2 text-xs text-[#9AA7B8]">
            Sisa batas rugi hari ini:{" "}
            <span className="font-mono font-semibold text-[#F0F4F8] tabular-nums">
              {unitLabel}
              {dailyRemaining.toFixed(2)}
            </span>{" "}
            / {unitLabel}
            {maxDailyAmt}
          </div>
        )}
      </div>

      {/* Split-pane asimetris: 58% Form Parameter (kiri) | 42% Panel Hasil Real-Time (kanan) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Panel Parameter Input */}
        <section
          aria-labelledby="calc-params-heading"
          className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4 sm:p-5 lg:col-span-7"
        >
          <h2
            id="calc-params-heading"
            className="text-base font-semibold text-[#F0F4F8]"
          >
            Parameter Posisi
          </h2>

          <div className="mt-4 space-y-5">
            {/* Baris 1: Instrumen & Tipe Akun */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#F0F4F8]">
                Instrumen
              </span>
              <div
                role="radiogroup"
                aria-label="Pilih instrumen trading"
                className="flex flex-wrap gap-2"
              >
                {PRESET_LIST.map((preset) => {
                  const selected = instrument === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectInstrument(preset)}
                      className={`min-h-[44px] rounded-[6px] border px-3.5 text-sm font-medium transition-colors duration-100 ${
                        selected
                          ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F0F4F8]"
                          : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8] hover:text-[#F0F4F8]"
                      }`}
                    >
                      {preset === "CUSTOM" ? "Custom" : preset}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#8796AA]">
                Contract size standar:{" "}
                <span className="font-mono tabular-nums text-[#9AA7B8]">
                  {instrument === "CUSTOM"
                    ? customContractSize || "0"
                    : INSTRUMENT_PRESETS[instrument].contractSize.toLocaleString(
                        "id-ID"
                      )}
                </span>{" "}
                {accountType === "cent" ? "(dibagi 100 untuk akun Cent)" : ""}
              </p>
            </div>

            {instrument === "CUSTOM" && (
              <div className="grid grid-cols-1 gap-3 rounded-[6px] border border-[#2A3340] bg-[#0F1216] p-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="custom-symbol"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Nama Pair
                  </label>
                  <input
                    id="custom-symbol"
                    type="text"
                    value={customSymbol}
                    onChange={(e) => setCustomSymbol(e.target.value)}
                    placeholder="Contoh: US30"
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8] placeholder:text-[#8796AA]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-contract"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Contract Size
                  </label>
                  <input
                    id="custom-contract"
                    type="text"
                    inputMode="decimal"
                    value={customContractSize}
                    onChange={(e) => setCustomContractSize(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-pip"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Ukuran 1 Pip
                  </label>
                  <input
                    id="custom-pip"
                    type="text"
                    inputMode="decimal"
                    value={customPipSize}
                    onChange={(e) => setCustomPipSize(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                  />
                </div>
              </div>
            )}

            {/* Tipe Akun */}
            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#F0F4F8]">
                Tipe Akun
              </span>
              <div
                role="radiogroup"
                aria-label="Pilih tipe akun"
                className="grid grid-cols-2 gap-2"
              >
                {(
                  [
                    { value: "standard", label: "Standard ($)" },
                    { value: "cent", label: "Cent (USC)" },
                  ] as const
                ).map((opt) => {
                  const selected = accountType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setAccountType(opt.value)}
                      className={`min-h-[44px] rounded-[6px] border px-3 text-sm font-medium transition-colors duration-100 ${
                        selected
                          ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F0F4F8]"
                          : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8] hover:text-[#F0F4F8]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Baris 2: Saldo & Risiko */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="calc-balance"
                  className="block text-sm font-medium text-[#F0F4F8]"
                >
                  Saldo Akun ({unitLabel})
                </label>
                <input
                  id="calc-balance"
                  type="text"
                  inputMode="decimal"
                  value={balanceStr}
                  onChange={(e) => setBalanceStr(e.target.value)}
                  placeholder="1000"
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums placeholder:text-[#8796AA]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="calc-risk"
                    className="block text-sm font-medium text-[#F0F4F8]"
                  >
                    Risiko per Trade
                  </label>
                  <div
                    role="radiogroup"
                    aria-label="Mode satuan risiko"
                    className="inline-flex rounded-[6px] border border-[#64748B] bg-[#0F1216] p-0.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={riskMode === "percent"}
                      onClick={() => setRiskMode("percent")}
                      className={`min-h-[32px] min-w-[44px] rounded-[4px] px-2.5 text-xs font-semibold ${
                        riskMode === "percent"
                          ? "bg-[#E5A93C] text-[#0F1216]"
                          : "text-[#9AA7B8] hover:text-[#F0F4F8]"
                      }`}
                    >
                      %
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={riskMode === "amount"}
                      onClick={() => setRiskMode("amount")}
                      className={`min-h-[32px] min-w-[44px] rounded-[4px] px-2.5 text-xs font-semibold ${
                        riskMode === "amount"
                          ? "bg-[#E5A93C] text-[#0F1216]"
                          : "text-[#9AA7B8] hover:text-[#F0F4F8]"
                      }`}
                    >
                      {unitLabel}
                    </button>
                  </div>
                </div>
                <input
                  id="calc-risk"
                  type="text"
                  inputMode="decimal"
                  value={riskValueStr}
                  onChange={(e) => setRiskValueStr(e.target.value)}
                  placeholder={riskMode === "percent" ? "1.0" : "10"}
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums placeholder:text-[#8796AA]"
                />
              </div>
            </div>

            {/* Baris 3: Toggle Mode Input Jarak (Harga Spesifik vs Jarak Pips) */}
            <div className="space-y-3 border-t border-[#2A3340] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#F0F4F8]">
                  Mode Input Jarak
                </span>
                <div
                  role="tablist"
                  aria-label="Mode input jarak Stop Loss dan Take Profit"
                  className="grid grid-cols-2 rounded-[6px] border border-[#64748B] bg-[#0F1216] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={distanceMode === "price"}
                    onClick={() => setDistanceMode("price")}
                    className={`min-h-[40px] rounded-[4px] px-3 text-xs font-semibold sm:text-sm ${
                      distanceMode === "price"
                        ? "bg-[#1F2630] text-[#F0F4F8]"
                        : "text-[#9AA7B8] hover:text-[#F0F4F8]"
                    }`}
                  >
                    Harga Spesifik
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={distanceMode === "pips"}
                    onClick={() => setDistanceMode("pips")}
                    className={`min-h-[40px] rounded-[4px] px-3 text-xs font-semibold sm:text-sm ${
                      distanceMode === "pips"
                        ? "bg-[#1F2630] text-[#F0F4F8]"
                        : "text-[#9AA7B8] hover:text-[#F0F4F8]"
                    }`}
                  >
                    Jarak Pips
                  </button>
                </div>
              </div>

              {distanceMode === "price" ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="calc-entry"
                      className="block text-sm font-medium text-[#F0F4F8]"
                    >
                      Harga Entry
                    </label>
                    <input
                      id="calc-entry"
                      type="text"
                      inputMode="decimal"
                      value={entryStr}
                      onChange={(e) => setEntryStr(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="calc-sl"
                      className="block text-sm font-medium text-[#F0F4F8]"
                    >
                      Stop Loss (SL)
                    </label>
                    <input
                      id="calc-sl"
                      type="text"
                      inputMode="decimal"
                      value={slStr}
                      onChange={(e) => setSlStr(e.target.value)}
                      className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="calc-tp"
                      className="block text-sm font-medium text-[#F0F4F8]"
                    >
                      Take Profit (TP)
                    </label>
                    <input
                      id="calc-tp"
                      type="text"
                      inputMode="decimal"
                      value={tpStr}
                      onChange={(e) => setTpStr(e.target.value)}
                      placeholder="Opsional"
                      className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums placeholder:text-[#8796AA]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="block text-sm font-medium text-[#F0F4F8]">
                        Arah Posisi
                      </span>
                      <div
                        role="radiogroup"
                        aria-label="Arah posisi"
                        className="mt-1.5 grid grid-cols-2 gap-2"
                      >
                        {(["BUY", "SELL"] as const).map((dir) => (
                          <button
                            key={dir}
                            type="button"
                            role="radio"
                            aria-checked={direction === dir}
                            onClick={() => setDirection(dir)}
                            className={`min-h-[44px] rounded-[6px] border text-sm font-semibold ${
                              direction === dir
                                ? dir === "BUY"
                                  ? "border-[#34D399] bg-[#34D399]/15 text-[#34D399]"
                                  : "border-[#F87171] bg-[#F87171]/15 text-[#F87171]"
                                : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8]"
                            }`}
                          >
                            {dir}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="calc-pips-entry"
                        className="block text-sm font-medium text-[#F0F4F8]"
                      >
                        Harga Entry{" "}
                        <span className="font-normal text-[#8796AA]">
                          {instrument === "USDJPY" ? "(wajib JPY)" : "(opsional)"}
                        </span>
                      </label>
                      <input
                        id="calc-pips-entry"
                        type="text"
                        inputMode="decimal"
                        value={entryStr}
                        onChange={(e) => setEntryStr(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="calc-sl-pips"
                        className="block text-sm font-medium text-[#F0F4F8]"
                      >
                        Jarak Stop Loss (Pips)
                      </label>
                      <input
                        id="calc-sl-pips"
                        type="text"
                        inputMode="decimal"
                        value={slPipsStr}
                        onChange={(e) => setSlPipsStr(e.target.value)}
                        className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="calc-tp-pips"
                        className="block text-sm font-medium text-[#F0F4F8]"
                      >
                        Jarak Take Profit (Pips)
                      </label>
                      <input
                        id="calc-tp-pips"
                        type="text"
                        inputMode="decimal"
                        value={tpPipsStr}
                        onChange={(e) => setTpPipsStr(e.target.value)}
                        placeholder="Opsional"
                        className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-[15px] text-[#F0F4F8] tabular-nums placeholder:text-[#8796AA]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Focal Point: Panel Hasil Real-Time */}
        <section
          aria-labelledby="calc-result-heading"
          aria-live="polite"
          className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4 sm:p-5 lg:sticky lg:top-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="calc-result-heading"
              className="text-base font-semibold text-[#F0F4F8]"
            >
              Rekomendasi Posisi
            </h2>
            {result.valid && (
              <span
                className={`rounded-[4px] border px-2 py-0.5 text-xs font-semibold ${
                  result.direction === "BUY"
                    ? "border-[#34D399]/50 bg-[#34D399]/10 text-[#34D399]"
                    : "border-[#F87171]/50 bg-[#F87171]/10 text-[#F87171]"
                }`}
              >
                {result.symbol} {result.direction}
              </span>
            )}
          </div>

          {/* Output Utama: Ukuran Lot */}
          <div className="mt-4 rounded-[8px] border border-[#2A3340] bg-[#0F1216] p-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#9AA7B8]">Ukuran Lot</p>
                <p className="mt-1 font-mono text-[clamp(2rem,4vw,2.75rem)] font-semibold leading-none text-[#F0F4F8] tabular-nums">
                  {result.valid ? result.lotSize.toFixed(2) : "0.00"}
                  <span className="ml-1.5 text-base font-normal text-[#9AA7B8]">
                    lot
                  </span>
                </p>
              </div>
              <button
                type="button"
                disabled={!result.valid}
                onClick={handleCopyLot}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-xs font-medium text-[#F0F4F8] hover:border-[#E5A93C] disabled:opacity-50"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Salin Lot</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Guardrail Risiko atau Validasi Error */}
          {!result.valid ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2.5 rounded-[6px] border border-[#F87171]/50 bg-[#F87171]/10 px-3 py-2.5 text-sm text-[#F87171]"
            >
              <AlertOctagon
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{result.error}</span>
            </div>
          ) : (
            <div
              className={`mt-3 flex items-start gap-2.5 rounded-[6px] border px-3 py-2.5 text-sm ${
                result.guardrailLevel === "danger"
                  ? "border-[#F87171]/60 bg-[#F87171]/10 text-[#F87171]"
                  : result.guardrailLevel === "warning"
                    ? "border-[#FBBF24]/60 bg-[#FBBF24]/10 text-[#FBBF24]"
                    : "border-[#34D399]/50 bg-[#34D399]/10 text-[#34D399]"
              }`}
            >
              {result.guardrailLevel === "danger" ? (
                <AlertOctagon
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : result.guardrailLevel === "warning" ? (
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>
                {result.guardrailMessage} ({result.riskPct.toFixed(2)}%)
              </span>
            </div>
          )}

          {/* Grid Rincian 2x2 */}
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-[6px] border border-[#2A3340] bg-[#0F1216] p-3">
              <dt className="text-xs text-[#9AA7B8]">Nominal Risiko</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#F87171] tabular-nums">
                {result.valid
                  ? `-${unitLabel}${result.riskAmount.toFixed(2)}`
                  : "-"}
              </dd>
            </div>
            <div className="rounded-[6px] border border-[#2A3340] bg-[#0F1216] p-3">
              <dt className="text-xs text-[#9AA7B8]">Potensi Profit</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#34D399] tabular-nums">
                {result.valid && result.potentialProfit > 0
                  ? `+${unitLabel}${result.potentialProfit.toFixed(2)}`
                  : "-"}
              </dd>
            </div>
            <div className="rounded-[6px] border border-[#2A3340] bg-[#0F1216] p-3">
              <dt className="text-xs text-[#9AA7B8]">Rasio R:R</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#F0F4F8] tabular-nums">
                {result.valid && result.rrRatio > 0
                  ? `1 : ${result.rrRatio.toFixed(2)}`
                  : "-"}
              </dd>
            </div>
            <div className="rounded-[6px] border border-[#2A3340] bg-[#0F1216] p-3">
              <dt className="text-xs text-[#9AA7B8]">Jarak SL / TP</dt>
              <dd className="mt-1 font-mono text-base font-semibold text-[#F0F4F8] tabular-nums">
                {result.valid
                  ? `${result.slPips} / ${result.tpPips > 0 ? result.tpPips : "-"} pips`
                  : "-"}
              </dd>
            </div>
          </dl>

          {/* Aksi Primer: Catat ke Jurnal */}
          <button
            type="button"
            disabled={!result.valid}
            onClick={handleSendToJournal}
            className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] bg-[#E5A93C] px-4 text-sm font-semibold text-[#0F1216] transition-opacity duration-100 hover:opacity-90 active:opacity-80 disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Catat ke Jurnal</span>
          </button>
        </section>
      </div>
    </div>
  );
}
