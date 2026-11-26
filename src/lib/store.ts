"use client";

import { getSupabaseBrowserClient, isSupabaseConfigured } from "./supabase";
import {
  DEFAULT_PROFILE,
  type CalcDraft,
  type Trade,
  type TradeInput,
  type TradingProfile,
} from "./types";

const PROFILE_KEY = "risklog_profile_v1";
const TRADES_KEY = "risklog_trades_v1";
const DRAFT_KEY = "risklog_calc_draft_v1";
export const MAX_CHART_IMAGE_BYTES = 2 * 1024 * 1024;

export interface AuthSessionUser {
  id: string;
  email: string;
}

export function getStorageMode(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function saveCalcDraft(draft: CalcDraft): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function consumeCalcDraft(): CalcDraft | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  window.sessionStorage.removeItem(DRAFT_KEY);
  try {
    return JSON.parse(raw) as CalcDraft;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthSessionUser | null> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return null;
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

export async function signOutUser(): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (!sb) return;
  await sb.auth.signOut();
}

export async function loadProfile(): Promise<TradingProfile> {
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const { data, error } = await sb
        .from("trading_profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw new Error(error.message);
      if (data) {
        return {
          id: data.id,
          initial_balance: Number(data.initial_balance),
          account_type: data.account_type,
          default_risk_pct: Number(data.default_risk_pct),
          max_daily_loss_pct: Number(data.max_daily_loss_pct),
          updated_at: data.updated_at,
        };
      }
      const created: TradingProfile = {
        ...DEFAULT_PROFILE,
        id: user.id,
        updated_at: new Date().toISOString(),
      };
      await sb.from("trading_profiles").upsert(created);
      return created;
    }
  }
  // shortcut: localStorage fallback when Supabase env/session is absent; configure .env.local to sync to PostgreSQL
  return readLocal<TradingProfile>(PROFILE_KEY, DEFAULT_PROFILE);
}

export async function saveProfile(
  updates: Pick<
    TradingProfile,
    "initial_balance" | "account_type" | "default_risk_pct" | "max_daily_loss_pct"
  >
): Promise<TradingProfile> {
  const now = new Date().toISOString();
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const payload = { id: user.id, ...updates, updated_at: now };
      const { error } = await sb.from("trading_profiles").upsert(payload);
      if (error) throw new Error(error.message);
      return payload;
    }
  }

  const next: TradingProfile = {
    ...DEFAULT_PROFILE,
    ...updates,
    updated_at: now,
  };
  writeLocal(PROFILE_KEY, next);
  return next;
}

export async function loadTrades(): Promise<Trade[]> {
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const { data, error } = await sb
        .from("trades")
        .select("*")
        .order("traded_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => ({
        ...row,
        entry_price: Number(row.entry_price),
        stop_loss: Number(row.stop_loss),
        take_profit: row.take_profit !== null ? Number(row.take_profit) : null,
        lot_size: Number(row.lot_size),
        risk_amount: Number(row.risk_amount),
        rr_ratio: Number(row.rr_ratio),
        pnl_amount: row.pnl_amount !== null ? Number(row.pnl_amount) : null,
      })) as Trade[];
    }
  }

  const localTrades = readLocal<Trade[]>(TRADES_KEY, []);
  return [...localTrades].sort(
    (a, b) => new Date(b.traded_at).getTime() - new Date(a.traded_at).getTime()
  );
}

export async function createTrade(input: TradeInput): Promise<Trade> {
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const { data, error } = await sb
        .from("trades")
        .insert({ ...input, user_id: user.id })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data as Trade;
    }
  }

  const created: Trade = {
    ...input,
    id: crypto.randomUUID(),
    user_id: "local-user",
    created_at: new Date().toISOString(),
  };
  const current = readLocal<Trade[]>(TRADES_KEY, []);
  writeLocal(TRADES_KEY, [created, ...current]);
  return created;
}

export async function updateTrade(
  id: string,
  input: TradeInput
): Promise<Trade> {
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const { data, error } = await sb
        .from("trades")
        .update(input)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data as Trade;
    }
  }

  const current = readLocal<Trade[]>(TRADES_KEY, []);
  let updated: Trade | null = null;
  const next = current.map((t) => {
    if (t.id !== id) return t;
    updated = { ...t, ...input };
    return updated;
  });
  if (!updated) throw new Error("Catatan transaksi tidak ditemukan.");
  writeLocal(TRADES_KEY, next);
  return updated;
}

export async function deleteTrade(id: string): Promise<void> {
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const { error } = await sb.from("trades").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return;
    }
  }

  const current = readLocal<Trade[]>(TRADES_KEY, []);
  writeLocal(
    TRADES_KEY,
    current.filter((t) => t.id !== id)
  );
}

export async function uploadChartImage(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Format gambar harus PNG, JPG, atau WebP.");
  }
  if (file.size > MAX_CHART_IMAGE_BYTES) {
    throw new Error("Ukuran file melebihi batas 2 MB.");
  }

  const sb = getSupabaseBrowserClient();
  if (sb) {
    const user = await getCurrentUser();
    if (user) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage
        .from("trade-charts")
        .upload(filePath, file, { upsert: false });
      if (error) throw new Error(`Gagal mengunggah gambar: ${error.message}`);
      const { data } = sb.storage.from("trade-charts").getPublicUrl(filePath);
      return data.publicUrl;
    }
  }

  // shortcut: local data URL storage when Supabase Storage is unavailable; constrained to <= 2MB
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.readAsDataURL(file);
  });
}
