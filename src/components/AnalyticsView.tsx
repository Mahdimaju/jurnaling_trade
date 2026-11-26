"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { computeAnalytics } from "@/lib/analytics";
import { loadProfile, loadTrades } from "@/lib/store";
import {
  DEFAULT_PROFILE,
  type Trade,
  type TradingProfile,
} from "@/lib/types";

export function AnalyticsView() {
  const [profile, setProfile] = useState<TradingProfile>(DEFAULT_PROFILE);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [barGroup, setBarGroup] = useState<"session" | "news">("session");
  const [referenceDate, setReferenceDate] = useState<Date | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [loadedProfile, loadedTrades] = await Promise.all([
        loadProfile(),
        loadTrades(),
      ]);
      setProfile(loadedProfile);
      setTrades(loadedTrades);
      setReferenceDate(new Date());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Data analitik tidak dapat dimuat. Periksa koneksi lalu coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadProfile(), loadTrades()])
      .then(([loadedProfile, loadedTrades]) => {
        if (!active) return;
        setProfile(loadedProfile);
        setTrades(loadedTrades);
        setReferenceDate(new Date());
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Data analitik tidak dapat dimuat. Periksa koneksi lalu coba lagi."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(
    () => computeAnalytics(trades, profile, referenceDate ?? new Date(0)),
    [trades, profile, referenceDate]
  );

  const unitLabel = profile.account_type === "cent" ? "USC" : "$";
  const ddClamped = Math.min(100, summary.dailyDrawdownUsedPct);
  const ddState =
    summary.dailyDrawdownUsedPct >= 100
      ? "danger"
      : summary.dailyDrawdownUsedPct >= 70
        ? "warning"
        : "safe";

  const barData = barGroup === "session" ? summary.bySession : summary.byNews;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[clamp(1.25rem,2vw,1.5rem)] font-semibold leading-tight text-[#F0F4F8]">
          Dashboard Analitik & Pelacak Harian
        </h1>
        <p className="mt-1 text-sm text-[#9AA7B8]">
          Pantau sisa batas kerugian hari ini, perkembangan ekuitas, dan performa per sesi.
        </p>
      </div>

      {loading ? (
        <div aria-live="polite" className="space-y-4">
          <p className="text-sm text-[#9AA7B8]">
            Menghitung ringkasan performa...
          </p>
          <div className="h-28 rounded-[10px] border border-[#2A3340] bg-[#171C23]" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-28 rounded-[10px] border border-[#2A3340] bg-[#171C23]" />
            <div className="h-28 rounded-[10px] border border-[#2A3340] bg-[#171C23]" />
          </div>
          <div className="h-[320px] rounded-[10px] border border-[#2A3340] bg-[#171C23]" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-[10px] border border-[#F87171]/50 bg-[#171C23] p-6 text-center"
        >
          <AlertOctagon
            className="mx-auto h-6 w-6 text-[#F87171]"
            aria-hidden="true"
          />
          <p className="mt-2 text-sm font-medium text-[#F0F4F8]">{error}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[#64748B] bg-[#1F2630] px-4 text-sm font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Muat Ulang</span>
          </button>
        </div>
      ) : (
        <>
          {/* Focal Point Teratas: Daily Drawdown Guard (FR-C2) */}
          <section
            aria-labelledby="dd-guard-heading"
            className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="dd-guard-heading"
                  className="text-base font-semibold text-[#F0F4F8]"
                >
                  Daily Drawdown Guard (Hari Ini)
                </h2>
                <p className="mt-0.5 text-xs text-[#9AA7B8]">
                  Batas rugi harian aktif: {profile.max_daily_loss_pct}% dari modal
                  awal ({unitLabel}
                  {summary.maxDailyLossAmount.toFixed(2)})
                </p>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-semibold ${
                  ddState === "danger"
                    ? "border-[#F87171]/60 bg-[#F87171]/10 text-[#F87171]"
                    : ddState === "warning"
                      ? "border-[#FBBF24]/60 bg-[#FBBF24]/10 text-[#FBBF24]"
                      : "border-[#34D399]/50 bg-[#34D399]/10 text-[#34D399]"
                }`}
              >
                {ddState === "danger" ? (
                  <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : ddState === "warning" ? (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {ddState === "danger"
                    ? "Batas rugi harian tercapai"
                    : ddState === "warning"
                      ? "Mendekati batas rugi harian"
                      : "Kuota risiko hari ini aman"}
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-mono font-semibold text-[#F0F4F8] tabular-nums">
                  Terpakai: -{unitLabel}
                  {summary.todayLoss.toFixed(2)} / -{unitLabel}
                  {summary.maxDailyLossAmount.toFixed(2)} (
                  {summary.dailyDrawdownUsedPct.toFixed(1)}%)
                </span>
                <span className="font-mono text-xs text-[#9AA7B8] tabular-nums">
                  Sisa kuota: {unitLabel}
                  {summary.dailyDrawdownRemaining.toFixed(2)}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Persentase batas kerugian harian terpakai"
                aria-valuenow={Math.round(ddClamped)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-3 w-full overflow-hidden rounded-[4px] bg-[#0F1216]"
              >
                <div
                  className={`h-full transition-[width] duration-150 ${
                    ddState === "danger"
                      ? "bg-[#F87171]"
                      : ddState === "warning"
                        ? "bg-[#FBBF24]"
                        : "bg-[#34D399]"
                  }`}
                  style={{ width: `${ddClamped}%` }}
                />
              </div>
            </div>
          </section>

          {summary.closedTrades === 0 ? (
            <section className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-8 text-center">
              <h2 className="text-base font-semibold text-[#F0F4F8]">
                Belum ada transaksi selesai untuk dianalisis
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#9AA7B8]">
                Grafik ekuitas dan metrik performa muncul setelah minimal 1
                transaksi di jurnal berstatus Win, Loss, atau Breakeven.
              </p>
              <Link
                href="/journal"
                className="mt-5 inline-flex min-h-[44px] items-center rounded-[6px] bg-[#E5A93C] px-4 text-sm font-semibold text-[#0F1216] hover:opacity-90"
              >
                Catat Transaksi
              </Link>
            </section>
          ) : (
            <>
              {/* Ringkasan KPI Berhierarki (FR-C1) */}
              <section aria-label="Ringkasan metrik performa" className="space-y-3">
                {/* 2 Metrik Utama */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-5">
                    <p className="text-xs font-medium text-[#9AA7B8]">
                      Total Net PnL
                    </p>
                    <p
                      className={`mt-2 font-mono text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-none tabular-nums ${
                        summary.netPnl > 0
                          ? "text-[#34D399]"
                          : summary.netPnl < 0
                            ? "text-[#F87171]"
                            : "text-[#F0F4F8]"
                      }`}
                    >
                      {summary.netPnl > 0 ? "+" : ""}
                      {unitLabel}
                      {summary.netPnl.toFixed(2)}
                    </p>
                    <p className="mt-2 font-mono text-xs text-[#9AA7B8] tabular-nums">
                      {summary.netPnlPct > 0 ? "+" : ""}
                      {summary.netPnlPct.toFixed(2)}% dari modal awal ({unitLabel}
                      {profile.initial_balance.toFixed(2)})
                    </p>
                  </div>

                  <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-5">
                    <p className="text-xs font-medium text-[#9AA7B8]">Win Rate</p>
                    <p className="mt-2 font-mono text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-none text-[#F0F4F8] tabular-nums">
                      {summary.winRate.toFixed(1)}%
                    </p>
                    <p className="mt-2 text-xs text-[#9AA7B8]">
                      {summary.winCount} Win, {summary.lossCount} Loss,{" "}
                      {summary.breakevenCount} Breakeven
                    </p>
                  </div>
                </div>

                {/* 3 Metrik Pendukung */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4">
                    <p className="text-xs text-[#9AA7B8]">Profit Factor</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#F0F4F8] tabular-nums">
                      {summary.profitFactor === null
                        ? "Tanpa Loss"
                        : summary.profitFactor.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4">
                    <p className="text-xs text-[#9AA7B8]">Rata-rata R:R</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#F0F4F8] tabular-nums">
                      {summary.avgRR > 0
                        ? `1 : ${summary.avgRR.toFixed(2)}`
                        : "-"}
                    </p>
                  </div>
                  <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4">
                    <p className="text-xs text-[#9AA7B8]">Total Transaksi</p>
                    <p className="mt-1 font-mono text-xl font-semibold text-[#F0F4F8] tabular-nums">
                      {summary.totalTrades}{" "}
                      <span className="text-xs font-normal text-[#9AA7B8]">
                        ({summary.closedTrades} selesai)
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              {/* Visualisasi Grafik (FR-C3) */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Grafik 1: Equity Curve */}
                <section
                  aria-labelledby="equity-heading"
                  className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4 sm:p-5 lg:col-span-7"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2
                      id="equity-heading"
                      className="text-base font-semibold text-[#F0F4F8]"
                    >
                      Perubahan Saldo Akun dari Waktu ke Waktu
                    </h2>
                    <span className="font-mono text-xs text-[#9AA7B8] tabular-nums">
                      Saldo saat ini: {unitLabel}
                      {summary.currentBalance.toFixed(2)}
                    </span>
                  </div>

                  <div className="mt-4 h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={summary.equityCurve}
                        margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid
                          stroke="#2A3340"
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          stroke="#8796AA"
                          tick={{ fill: "#9AA7B8", fontSize: 12 }}
                        />
                        <YAxis
                          stroke="#8796AA"
                          tick={{ fill: "#9AA7B8", fontSize: 12 }}
                          width={64}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0F1216",
                            borderColor: "#64748B",
                            borderRadius: "6px",
                            color: "#F0F4F8",
                            fontSize: "12px",
                          }}
                          formatter={(val) => [
                            `${unitLabel}${Number(val).toFixed(2)}`,
                            "Saldo",
                          ]}
                        />
                        <ReferenceLine
                          y={profile.initial_balance}
                          stroke="#64748B"
                          strokeDasharray="4 4"
                        />
                        <Line
                          type="monotone"
                          dataKey="balance"
                          stroke="#E5A93C"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: "#E5A93C" }}
                          activeDot={{ r: 5, fill: "#F0F4F8" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Grafik 2: Performa Berdasarkan Sesi Pasar / Tag Berita */}
                <section
                  aria-labelledby="context-chart-heading"
                  className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4 sm:p-5 lg:col-span-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      id="context-chart-heading"
                      className="text-base font-semibold text-[#F0F4F8]"
                    >
                      Total PnL per Konteks
                    </h2>
                    <div
                      role="tablist"
                      aria-label="Kelompok grafik batang"
                      className="inline-flex rounded-[6px] border border-[#64748B] bg-[#0F1216] p-0.5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={barGroup === "session"}
                        onClick={() => setBarGroup("session")}
                        className={`min-h-[36px] rounded-[4px] px-2.5 text-xs font-semibold ${
                          barGroup === "session"
                            ? "bg-[#1F2630] text-[#F0F4F8]"
                            : "text-[#9AA7B8]"
                        }`}
                      >
                        Sesi Pasar
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={barGroup === "news"}
                        onClick={() => setBarGroup("news")}
                        className={`min-h-[36px] rounded-[4px] px-2.5 text-xs font-semibold ${
                          barGroup === "news"
                            ? "bg-[#1F2630] text-[#F0F4F8]"
                            : "text-[#9AA7B8]"
                        }`}
                      >
                        Tag Berita
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={barData}
                        margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid
                          stroke="#2A3340"
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          stroke="#8796AA"
                          tick={{ fill: "#9AA7B8", fontSize: 11 }}
                        />
                        <YAxis
                          stroke="#8796AA"
                          tick={{ fill: "#9AA7B8", fontSize: 12 }}
                          width={54}
                        />
                        <ReferenceLine y={0} stroke="#64748B" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#0F1216",
                            borderColor: "#64748B",
                            borderRadius: "6px",
                            color: "#F0F4F8",
                            fontSize: "12px",
                          }}
                          formatter={(val) => [
                            `${unitLabel}${Number(val).toFixed(2)}`,
                            "Net PnL",
                          ]}
                        />
                        <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                          {barData.map((entry) => (
                            <Cell
                              key={entry.key}
                              fill={entry.pnl >= 0 ? "#34D399" : "#F87171"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
