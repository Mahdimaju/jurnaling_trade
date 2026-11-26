"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertOctagon,
  ExternalLink,
  ImagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { parseDecimal } from "@/lib/calculator";
import {
  consumeCalcDraft,
  createTrade,
  deleteTrade,
  loadTrades,
  updateTrade,
  uploadChartImage,
} from "@/lib/store";
import {
  EMOTION_OPTIONS,
  NEWS_OPTIONS,
  SESSION_OPTIONS,
  STATUS_OPTIONS,
  type EmotionTag,
  type MarketSession,
  type NewsTag,
  type Trade,
  type TradeDirection,
  type TradeInput,
  type TradeStatus,
} from "@/lib/types";

interface FormState {
  traded_at: string;
  instrument: string;
  direction: TradeDirection;
  entry_price: string;
  stop_loss: string;
  take_profit: string;
  lot_size: string;
  risk_amount: string;
  rr_ratio: string;
  status: TradeStatus;
  pnl_amount: string;
  session: MarketSession;
  news_tag: NewsTag;
  emotion_tag: EmotionTag;
  notes: string;
  chart_image_url: string;
}

function toLocalDateTimeInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function createEmptyForm(withCurrentTime = false): FormState {
  return {
    traded_at: withCurrentTime ? toLocalDateTimeInput() : "",
    instrument: "XAUUSD",
    direction: "BUY",
    entry_price: "",
    stop_loss: "",
    take_profit: "",
    lot_size: "0.01",
    risk_amount: "",
    rr_ratio: "",
    status: "planned",
    pnl_amount: "",
    session: "london",
    news_tag: "none",
    emotion_tag: "disciplined",
    notes: "",
    chart_image_url: "",
  };
}

function labelFor<T extends string>(
  list: { value: T; label: string }[],
  value: T
): string {
  return list.find((item) => item.value === value)?.label ?? value;
}

function statusBadgeClass(status: TradeStatus): string {
  switch (status) {
    case "win":
      return "border-[#34D399]/50 bg-[#34D399]/10 text-[#34D399]";
    case "loss":
      return "border-[#F87171]/50 bg-[#F87171]/10 text-[#F87171]";
    case "breakeven":
      return "border-[#FBBF24]/50 bg-[#FBBF24]/10 text-[#FBBF24]";
    case "running":
      return "border-[#E5A93C]/50 bg-[#E5A93C]/10 text-[#E5A93C]";
    default:
      return "border-[#64748B] bg-[#1F2630] text-[#9AA7B8]";
  }
}

export function JournalView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filter states (FR-B3)
  const [query, setQuery] = useState("");
  const [filterInstrument, setFilterInstrument] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [filterNews, setFilterNews] = useState<string>("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Modal / Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await loadTrades();
      setTrades(list);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data jurnal dari server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadTrades()
      .then((list) => {
        if (active) setTrades(list);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data jurnal dari server."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Terima data kalkulator dari "Catat ke Jurnal" (FR-A5)
  useEffect(() => {
    if (searchParams.get("new") !== "1") return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const draft = consumeCalcDraft();
      const next = createEmptyForm(true);
      if (draft) {
        next.instrument = draft.instrument;
        next.direction = draft.direction;
        next.entry_price = draft.entry_price ? String(draft.entry_price) : "";
        next.stop_loss = draft.stop_loss ? String(draft.stop_loss) : "";
        next.take_profit =
          draft.take_profit !== null ? String(draft.take_profit) : "";
        next.lot_size = String(draft.lot_size);
        next.risk_amount = String(draft.risk_amount);
        next.rr_ratio = draft.rr_ratio > 0 ? String(draft.rr_ratio) : "";
        next.status = "planned";
      }
      setEditingId(null);
      setForm(next);
      setFormError(null);
      setUploadError(null);
      setDrawerOpen(true);
      router.replace("/journal", { scroll: false });
    });
    return () => {
      active = false;
    };
  }, [searchParams, router]);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    setEditingId(null);
    setFormError(null);
    setUploadError(null);
    requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, closeDrawer]);

  function openNewDrawer(trigger?: HTMLButtonElement | null) {
    lastTriggerRef.current = trigger ?? null;
    setEditingId(null);
    setForm(createEmptyForm(true));
    setFormError(null);
    setUploadError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(trade: Trade, trigger?: HTMLButtonElement | null) {
    lastTriggerRef.current = trigger ?? null;
    setEditingId(trade.id);
    setForm({
      traded_at: toLocalDateTimeInput(trade.traded_at),
      instrument: trade.instrument,
      direction: trade.direction,
      entry_price: String(trade.entry_price),
      stop_loss: String(trade.stop_loss),
      take_profit: trade.take_profit !== null ? String(trade.take_profit) : "",
      lot_size: String(trade.lot_size),
      risk_amount: String(trade.risk_amount),
      rr_ratio: trade.rr_ratio > 0 ? String(trade.rr_ratio) : "",
      status: trade.status,
      pnl_amount: trade.pnl_amount !== null ? String(trade.pnl_amount) : "",
      session: trade.session,
      news_tag: trade.news_tag,
      emotion_tag: trade.emotion_tag,
      notes: trade.notes,
      chart_image_url: trade.chart_image_url ?? "",
    });
    setFormError(null);
    setUploadError(null);
    setDrawerOpen(true);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const url = await uploadChartImage(file);
      setForm((prev) => ({ ...prev, chart_image_url: url }));
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah gambar, silakan coba lagi."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const instrument = form.instrument.trim().toUpperCase();
    const entry = parseDecimal(form.entry_price);
    const sl = parseDecimal(form.stop_loss);
    const tp = form.take_profit.trim() ? parseDecimal(form.take_profit) : null;
    const lot = parseDecimal(form.lot_size);
    const risk = form.risk_amount.trim() ? parseDecimal(form.risk_amount) : 0;
    let rr = form.rr_ratio.trim() ? parseDecimal(form.rr_ratio) : 0;
    const pnl = form.pnl_amount.trim() ? parseDecimal(form.pnl_amount) : null;

    if (!instrument) {
      setFormError("Instrumen wajib diisi.");
      return;
    }
    if (!Number.isFinite(entry) || entry <= 0) {
      setFormError("Harga Entry harus berupa angka lebih dari 0.");
      return;
    }
    if (!Number.isFinite(sl) || sl <= 0) {
      setFormError("Harga Stop Loss harus berupa angka lebih dari 0.");
      return;
    }
    if (!Number.isFinite(lot) || lot <= 0) {
      setFormError("Ukuran Lot harus lebih dari 0.");
      return;
    }
    if (
      (form.status === "win" ||
        form.status === "loss" ||
        form.status === "breakeven") &&
      (pnl === null || !Number.isFinite(pnl))
    ) {
      setFormError(
        "Masukkan nilai PnL Aktual ($) untuk transaksi yang sudah ditutup."
      );
      return;
    }

    if ((!Number.isFinite(rr) || rr === 0) && tp !== null && Number.isFinite(tp)) {
      const slDiff = Math.abs(entry - sl);
      if (slDiff > 0) {
        rr = Math.round((Math.abs(tp - entry) / slDiff) * 100) / 100;
      }
    }

    const payload: TradeInput = {
      instrument,
      direction: form.direction,
      entry_price: entry,
      stop_loss: sl,
      take_profit: tp !== null && Number.isFinite(tp) ? tp : null,
      lot_size: lot,
      risk_amount: Number.isFinite(risk) ? risk : 0,
      rr_ratio: Number.isFinite(rr) ? rr : 0,
      status: form.status,
      pnl_amount: pnl !== null && Number.isFinite(pnl) ? pnl : null,
      session: form.session,
      news_tag: form.news_tag,
      emotion_tag: form.emotion_tag,
      notes: form.notes.trim(),
      chart_image_url: form.chart_image_url.trim() || null,
      traded_at: form.traded_at
        ? new Date(form.traded_at).toISOString()
        : new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateTrade(editingId, payload);
        setFeedback("Catatan transaksi berhasil diperbarui.");
      } else {
        await createTrade(payload);
        setFeedback("Catatan transaksi berhasil disimpan ke jurnal.");
      }
      await fetchAll();
      closeDrawer();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan transaksi."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteTrade(id);
      setConfirmDeleteId(null);
      setFeedback("Transaksi berhasil dihapus.");
      await fetchAll();
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Gagal menghapus transaksi."
      );
    }
  }

  const uniqueInstruments = useMemo(() => {
    const set = new Set<string>();
    trades.forEach((t) => set.add(t.instrument));
    return Array.from(set).sort();
  }, [trades]);

  const hasActiveFilter =
    query.trim() !== "" ||
    filterInstrument !== "ALL" ||
    filterStatus !== "ALL" ||
    filterNews !== "ALL" ||
    dateFrom !== "" ||
    dateTo !== "";

  function resetFilters() {
    setQuery("");
    setFilterInstrument("ALL");
    setFilterStatus("ALL");
    setFilterNews("ALL");
    setDateFrom("");
    setDateTo("");
  }

  const filteredTrades = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trades.filter((t) => {
      if (filterInstrument !== "ALL" && t.instrument !== filterInstrument)
        return false;
      if (filterStatus !== "ALL" && t.status !== filterStatus) return false;
      if (filterNews !== "ALL" && t.news_tag !== filterNews) return false;
      if (dateFrom) {
        const fromTs = new Date(`${dateFrom}T00:00:00`).getTime();
        if (new Date(t.traded_at).getTime() < fromTs) return false;
      }
      if (dateTo) {
        const toTs = new Date(`${dateTo}T23:59:59.999`).getTime();
        if (new Date(t.traded_at).getTime() > toTs) return false;
      }
      if (q) {
        const haystack = `${t.instrument} ${t.notes} ${t.direction}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [trades, query, filterInstrument, filterStatus, filterNews, dateFrom, dateTo]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(1.25rem,2vw,1.5rem)] font-semibold leading-tight text-[#F0F4F8]">
            Jurnal Trading Harian
          </h1>
          <p className="mt-1 text-sm text-[#9AA7B8]">
            Catat hasil eksekusi, sesi pasar, tag berita ekonomi, dan evaluasi psikologi.
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => openNewDrawer(e.currentTarget)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#E5A93C] px-4 text-sm font-semibold text-[#0F1216] hover:opacity-90 active:opacity-80"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Transaksi</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-[6px] border border-[#34D399]/50 bg-[#34D399]/10 px-4 py-2.5 text-sm text-[#34D399]"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup notifikasi"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] hover:bg-[#34D399]/15"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Filter Bar (FR-B3) */}
      <section
        aria-label="Filter riwayat jurnal"
        className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="sm:col-span-2">
            <label
              htmlFor="journal-search"
              className="block text-xs font-medium text-[#9AA7B8]"
            >
              Cari Instrumen atau Catatan
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8796AA]"
                aria-hidden="true"
              />
              <input
                id="journal-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari XAUUSD, breakout..."
                className="min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] pl-9 pr-3 text-sm text-[#F0F4F8] placeholder:text-[#8796AA]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-instrument"
              className="block text-xs font-medium text-[#9AA7B8]"
            >
              Instrumen
            </label>
            <select
              id="filter-instrument"
              value={filterInstrument}
              onChange={(e) => setFilterInstrument(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8]"
            >
              <option value="ALL">Semua Pair</option>
              {uniqueInstruments.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-medium text-[#9AA7B8]"
            >
              Status Hasil
            </label>
            <select
              id="filter-status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8]"
            >
              <option value="ALL">Semua Status</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-news"
              className="block text-xs font-medium text-[#9AA7B8]"
            >
              Tag Berita
            </label>
            <select
              id="filter-news"
              value={filterNews}
              onChange={(e) => setFilterNews(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8]"
            >
              <option value="ALL">Semua Berita</option>
              {NEWS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1">
            <div>
              <label
                htmlFor="filter-from"
                className="block text-xs font-medium text-[#9AA7B8]"
              >
                Dari
              </label>
              <input
                id="filter-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-2 text-xs text-[#F0F4F8]"
              />
            </div>
            <div>
              <label
                htmlFor="filter-to"
                className="block text-xs font-medium text-[#9AA7B8]"
              >
                Sampai
              </label>
              <input
                id="filter-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-2 text-xs text-[#F0F4F8]"
              />
            </div>
          </div>
        </div>

        {hasActiveFilter && (
          <div className="mt-3 flex items-center justify-between border-t border-[#2A3340] pt-3 text-xs text-[#9AA7B8]">
            <span>
              Menampilkan {filteredTrades.length} dari {trades.length} transaksi.
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-xs font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filter</span>
            </button>
          </div>
        )}
      </section>

      {/* States: Loading / Error / Empty / Data */}
      {loading ? (
        <div
          aria-live="polite"
          className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4"
        >
          <p className="mb-3 text-sm text-[#9AA7B8]">Memuat riwayat jurnal...</p>
          <div className="space-y-2.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 rounded-[6px] bg-[#1F2630]"
                aria-hidden="true"
              />
            ))}
          </div>
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-[10px] border border-[#F87171]/50 bg-[#171C23] p-6 text-center"
        >
          <AlertOctagon
            className="mx-auto h-6 w-6 text-[#F87171]"
            aria-hidden="true"
          />
          <p className="mt-2 text-sm font-medium text-[#F0F4F8]">{loadError}</p>
          <button
            type="button"
            onClick={fetchAll}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-[6px] border border-[#64748B] bg-[#1F2630] px-4 text-sm font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
          >
            Coba Lagi
          </button>
        </div>
      ) : trades.length === 0 ? (
        <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-8 text-center">
          <p className="text-base font-semibold text-[#F0F4F8]">
            Belum ada catatan transaksi
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#9AA7B8]">
            Hitung setup pertama Anda di Kalkulator Risiko lalu klik Catat ke Jurnal,
            atau tambahkan transaksi secara manual.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-[6px] bg-[#E5A93C] px-4 text-sm font-semibold text-[#0F1216] hover:opacity-90"
            >
              Buka Kalkulator
            </Link>
            <button
              type="button"
              onClick={(e) => openNewDrawer(e.currentTarget)}
              className="inline-flex min-h-[44px] items-center rounded-[6px] border border-[#64748B] bg-[#1F2630] px-4 text-sm font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
            >
              Tambah Transaksi Manual
            </button>
          </div>
        </div>
      ) : filteredTrades.length === 0 ? (
        <div className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-8 text-center">
          <p className="text-base font-semibold text-[#F0F4F8]">
            Tidak ada transaksi yang cocok dengan filter saat ini
          </p>
          <p className="mt-1 text-sm text-[#9AA7B8]">
            Ubah kriteria pencarian atau reset filter untuk melihat seluruh riwayat.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[#64748B] bg-[#1F2630] px-4 text-sm font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Filter</span>
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table (>= 768px) */}
          <div className="hidden overflow-x-auto rounded-[10px] border border-[#2A3340] bg-[#171C23] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#2A3340] text-xs font-medium text-[#9AA7B8]">
                  <th className="px-4 py-3">Waktu & Sesi</th>
                  <th className="px-4 py-3">Instrumen & Arah</th>
                  <th className="px-4 py-3">Lot & R:R</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">PnL Aktual</th>
                  <th className="px-4 py-3">Berita & Psikologi</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A3340]">
                {filteredTrades.map((trade) => {
                  const dateLabel = new Date(trade.traded_at).toLocaleString(
                    "id-ID",
                    {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  );
                  return (
                    <tr key={trade.id} className="hover:bg-[#1F2630]/40">
                      <td className="px-4 py-3 align-top">
                        <p className="font-mono text-xs text-[#F0F4F8] tabular-nums">
                          {dateLabel}
                        </p>
                        <p className="mt-0.5 text-xs text-[#9AA7B8]">
                          {labelFor(SESSION_OPTIONS, trade.session)}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F0F4F8]">
                            {trade.instrument}
                          </span>
                          <span
                            className={`rounded-[4px] border px-1.5 py-0.5 text-xs font-semibold ${
                              trade.direction === "BUY"
                                ? "border-[#34D399]/50 text-[#34D399]"
                                : "border-[#F87171]/50 text-[#F87171]"
                            }`}
                          >
                            {trade.direction}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-[#8796AA] tabular-nums">
                          E {trade.entry_price} / SL {trade.stop_loss}
                          {trade.take_profit !== null
                            ? ` / TP ${trade.take_profit}`
                            : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top font-mono tabular-nums">
                        <p className="text-[#F0F4F8]">
                          {trade.lot_size.toFixed(2)} lot
                        </p>
                        <p className="mt-0.5 text-xs text-[#9AA7B8]">
                          {trade.rr_ratio > 0
                            ? `1 : ${trade.rr_ratio.toFixed(2)}`
                            : "R:R -"}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-block rounded-[4px] border px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(
                            trade.status
                          )}`}
                        >
                          {labelFor(STATUS_OPTIONS, trade.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right align-top font-mono font-semibold tabular-nums">
                        {trade.pnl_amount === null ? (
                          <span className="text-[#8796AA]">-</span>
                        ) : (
                          <span
                            className={
                              trade.pnl_amount > 0
                                ? "text-[#34D399]"
                                : trade.pnl_amount < 0
                                  ? "text-[#F87171]"
                                  : "text-[#F0F4F8]"
                            }
                          >
                            {trade.pnl_amount > 0 ? "+" : ""}$
                            {trade.pnl_amount.toFixed(2)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="rounded-[4px] border border-[#2A3340] bg-[#0F1216] px-2 py-0.5 text-xs text-[#9AA7B8]">
                            {labelFor(NEWS_OPTIONS, trade.news_tag)}
                          </span>
                          <span className="rounded-[4px] border border-[#2A3340] bg-[#0F1216] px-2 py-0.5 text-xs text-[#9AA7B8]">
                            {labelFor(EMOTION_OPTIONS, trade.emotion_tag)}
                          </span>
                        </div>
                        {trade.chart_image_url && (
                          <a
                            href={trade.chart_image_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-xs text-[#E5A93C] hover:underline"
                          >
                            <span>Lihat chart</span>
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right align-top">
                        {confirmDeleteId === trade.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDelete(trade.id)}
                              className="min-h-[36px] rounded-[6px] bg-[#F87171] px-2.5 text-xs font-semibold text-[#0F1216]"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] rounded-[6px] border border-[#64748B] bg-[#1F2630] px-2.5 text-xs text-[#F0F4F8]"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) =>
                                openEditDrawer(trade, e.currentTarget)
                              }
                              aria-label={`Edit transaksi ${trade.instrument}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#64748B] bg-[#1F2630] text-[#F0F4F8] hover:border-[#E5A93C]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(trade.id)}
                              aria-label={`Hapus transaksi ${trade.instrument}`}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#64748B] bg-[#1F2630] text-[#F87171] hover:border-[#F87171]"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (< 768px) */}
          <div className="space-y-3 md:hidden">
            {filteredTrades.map((trade) => (
              <article
                key={trade.id}
                className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-[#F0F4F8]">
                        {trade.instrument}
                      </h2>
                      <span
                        className={`rounded-[4px] border px-1.5 py-0.5 text-xs font-semibold ${
                          trade.direction === "BUY"
                            ? "border-[#34D399]/50 text-[#34D399]"
                            : "border-[#F87171]/50 text-[#F87171]"
                        }`}
                      >
                        {trade.direction}
                      </span>
                      <span
                        className={`rounded-[4px] border px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(
                          trade.status
                        )}`}
                      >
                        {labelFor(STATUS_OPTIONS, trade.status)}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#9AA7B8] tabular-nums">
                      {new Date(trade.traded_at).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <p className="font-mono text-base font-semibold tabular-nums">
                    {trade.pnl_amount === null ? (
                      <span className="text-[#8796AA]">-</span>
                    ) : (
                      <span
                        className={
                          trade.pnl_amount > 0
                            ? "text-[#34D399]"
                            : trade.pnl_amount < 0
                              ? "text-[#F87171]"
                              : "text-[#F0F4F8]"
                        }
                      >
                        {trade.pnl_amount > 0 ? "+" : ""}$
                        {trade.pnl_amount.toFixed(2)}
                      </span>
                    )}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#9AA7B8]">
                  <span className="font-mono text-[#F0F4F8] tabular-nums">
                    {trade.lot_size.toFixed(2)} lot
                  </span>
                  <span>
                    {trade.rr_ratio > 0 ? `R:R 1:${trade.rr_ratio.toFixed(2)}` : ""}
                  </span>
                  <span>{labelFor(SESSION_OPTIONS, trade.session)}</span>
                  <span>{labelFor(NEWS_OPTIONS, trade.news_tag)}</span>
                  <span>{labelFor(EMOTION_OPTIONS, trade.emotion_tag)}</span>
                </div>

                {trade.notes && (
                  <p className="mt-2 line-clamp-2 text-sm text-[#9AA7B8]">
                    {trade.notes}
                  </p>
                )}

                <div className="mt-3 flex items-center gap-2 border-t border-[#2A3340] pt-3">
                  <button
                    type="button"
                    onClick={(e) => openEditDrawer(trade, e.currentTarget)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm font-medium text-[#F0F4F8]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>Edit / Evaluasi</span>
                  </button>
                  {confirmDeleteId === trade.id ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(trade.id)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] bg-[#F87171] px-4 text-sm font-semibold text-[#0F1216]"
                    >
                      Konfirmasi Hapus
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(trade.id)}
                      aria-label={`Hapus transaksi ${trade.instrument}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] border border-[#64748B] bg-[#1F2630] text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Slide-over / Modal Form Entri & Evaluasi (FR-B1 & FR-B2) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trade-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <div className="flex h-dvh w-full max-w-xl flex-col border-l border-[#2A3340] bg-[#171C23] shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
            <div className="flex items-center justify-between border-b border-[#2A3340] px-5 py-4">
              <h2
                id="trade-modal-title"
                className="text-base font-semibold text-[#F0F4F8]"
              >
                {editingId ? "Edit & Evaluasi Transaksi" : "Catat Transaksi Baru"}
              </h2>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Tutup formulir transaksi"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[6px] text-[#9AA7B8] hover:bg-[#1F2630] hover:text-[#F0F4F8]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-8"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-[6px] border border-[#F87171]/60 bg-[#F87171]/10 px-3 py-2.5 text-sm text-[#F87171]"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="trade-datetime"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Tanggal & Waktu
                  </label>
                  <input
                    id="trade-datetime"
                    type="datetime-local"
                    value={form.traded_at}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, traded_at: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trade-instrument"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Instrumen
                  </label>
                  <input
                    id="trade-instrument"
                    type="text"
                    required
                    value={form.instrument}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, instrument: e.target.value }))
                    }
                    placeholder="XAUUSD"
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm uppercase text-[#F0F4F8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="block text-xs font-medium text-[#9AA7B8]">
                    Arah
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {(["BUY", "SELL"] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({ ...prev, direction: dir }))
                        }
                        className={`min-h-[44px] rounded-[6px] border text-sm font-semibold ${
                          form.direction === dir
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
                    htmlFor="trade-lot"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Ukuran Lot
                  </label>
                  <input
                    id="trade-lot"
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.lot_size}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, lot_size: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="trade-entry"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Entry
                  </label>
                  <input
                    id="trade-entry"
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.entry_price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, entry_price: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trade-sl"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Stop Loss
                  </label>
                  <input
                    id="trade-sl"
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.stop_loss}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stop_loss: e.target.value }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="trade-tp"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Take Profit
                  </label>
                  <input
                    id="trade-tp"
                    type="text"
                    inputMode="decimal"
                    value={form.take_profit}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, take_profit: e.target.value }))
                    }
                    placeholder="Opsional"
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums placeholder:text-[#8796AA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="trade-status"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    Status Hasil
                  </label>
                  <select
                    id="trade-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as TradeStatus,
                      }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="trade-pnl"
                    className="block text-xs font-medium text-[#9AA7B8]"
                  >
                    PnL Aktual ($)
                  </label>
                  <input
                    id="trade-pnl"
                    type="text"
                    inputMode="decimal"
                    value={form.pnl_amount}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, pnl_amount: e.target.value }))
                    }
                    placeholder="Contoh: 25.5 atau -10"
                    className="mt-1 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums placeholder:text-[#8796AA]"
                  />
                </div>
              </div>

              {/* Sesi Pasar */}
              <div>
                <span className="block text-xs font-medium text-[#9AA7B8]">
                  Sesi Pasar
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {SESSION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={form.session === opt.value}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, session: opt.value }))
                      }
                      className={`min-h-[44px] rounded-[6px] border px-3 text-xs font-medium ${
                        form.session === opt.value
                          ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F0F4F8]"
                          : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tag Berita */}
              <div>
                <span className="block text-xs font-medium text-[#9AA7B8]">
                  Tag Berita (High-Impact)
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {NEWS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={form.news_tag === opt.value}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, news_tag: opt.value }))
                      }
                      className={`min-h-[44px] rounded-[6px] border px-3 text-xs font-medium ${
                        form.news_tag === opt.value
                          ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F0F4F8]"
                          : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Psikologi */}
              <div>
                <span className="block text-xs font-medium text-[#9AA7B8]">
                  Kondisi Psikologi
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {EMOTION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={form.emotion_tag === opt.value}
                      onClick={() =>
                        setForm((prev) => ({ ...prev, emotion_tag: opt.value }))
                      }
                      className={`min-h-[44px] rounded-[6px] border px-3 text-xs font-medium ${
                        form.emotion_tag === opt.value
                          ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F0F4F8]"
                          : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Catatan */}
              <div>
                <label
                  htmlFor="trade-notes"
                  className="block text-xs font-medium text-[#9AA7B8]"
                >
                  Catatan Setup & Evaluasi
                </label>
                <textarea
                  id="trade-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Alasan entry, konfirmasi struktur, atau pelajaran setelah close..."
                  className="mt-1 w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] p-3 text-sm text-[#F0F4F8] placeholder:text-[#8796AA]"
                />
              </div>

              {/* Bukti Visual Chart (Unggah <= 2MB atau Tautan) */}
              <div className="space-y-2 rounded-[6px] border border-[#2A3340] bg-[#0F1216] p-3">
                <label
                  htmlFor="trade-chart-url"
                  className="block text-xs font-medium text-[#9AA7B8]"
                >
                  Bukti Screenshot Chart (Tautan TradingView atau Unggah Maks. 2 MB)
                </label>
                <input
                  id="trade-chart-url"
                  type="url"
                  value={form.chart_image_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      chart_image_url: e.target.value,
                    }))
                  }
                  placeholder="https://www.tradingview.com/x/..."
                  className="min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8] placeholder:text-[#8796AA]"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="trade-chart-file"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-xs font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {uploading
                        ? "Mengunggah gambar..."
                        : "Unggah Screenshot Chart"}
                    </span>
                  </label>
                  <input
                    id="trade-chart-file"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  {form.chart_image_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, chart_image_url: "" }))
                      }
                      className="min-h-[44px] rounded-[6px] px-2 text-xs text-[#F87171] hover:underline"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>
                {uploadError && (
                  <p role="alert" className="text-xs text-[#F87171]">
                    {uploadError}
                  </p>
                )}
                {form.chart_image_url &&
                  (form.chart_image_url.startsWith("data:image/") ||
                    /\.(png|jpe?g|webp)(\?.*)?$/i.test(form.chart_image_url)) && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-[6px] border border-[#2A3340] bg-[#171C23]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.chart_image_url}
                        alt={`Pratinjau chart ${form.instrument}`}
                        width={640}
                        height={360}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#2A3340] pt-4">
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="min-h-[44px] rounded-[6px] border border-[#64748B] bg-[#1F2630] px-4 text-sm font-medium text-[#F0F4F8]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="min-h-[44px] rounded-[6px] bg-[#E5A93C] px-5 text-sm font-semibold text-[#0F1216] hover:opacity-90 disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingId
                      ? "Simpan Perubahan"
                      : "Simpan ke Jurnal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
