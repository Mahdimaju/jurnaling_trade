"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, HardDrive } from "lucide-react";
import { parseDecimal } from "@/lib/calculator";
import {
  getCurrentUser,
  getStorageMode,
  loadProfile,
  saveProfile,
  type AuthSessionUser,
} from "@/lib/store";
import { DEFAULT_PROFILE, type AccountType } from "@/lib/types";

export function SettingsView() {
  const [balanceStr, setBalanceStr] = useState(
    String(DEFAULT_PROFILE.initial_balance)
  );
  const [accountType, setAccountType] = useState<AccountType>(
    DEFAULT_PROFILE.account_type
  );
  const [defaultRiskStr, setDefaultRiskStr] = useState(
    String(DEFAULT_PROFILE.default_risk_pct)
  );
  const [maxDailyLossStr, setMaxDailyLossStr] = useState(
    String(DEFAULT_PROFILE.max_daily_loss_pct)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const storageMode = getStorageMode();

  useEffect(() => {
    let mounted = true;
    Promise.all([loadProfile(), getCurrentUser()])
      .then(([profile, sessionUser]) => {
        if (!mounted) return;
        setBalanceStr(String(profile.initial_balance));
        setAccountType(profile.account_type);
        setDefaultRiskStr(String(profile.default_risk_pct));
        setMaxDailyLossStr(String(profile.max_daily_loss_pct));
        setUser(sessionUser);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(
          err instanceof Error ? err.message : "Gagal memuat profil risiko."
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);

    const balance = parseDecimal(balanceStr);
    const defaultRisk = parseDecimal(defaultRiskStr);
    const maxDaily = parseDecimal(maxDailyLossStr);

    if (!Number.isFinite(balance) || balance <= 0) {
      setError("Modal awal harus lebih besar dari 0.");
      return;
    }
    if (!Number.isFinite(defaultRisk) || defaultRisk <= 0 || defaultRisk > 100) {
      setError("Risiko default per trade harus antara 0.1% hingga 100%.");
      return;
    }
    if (!Number.isFinite(maxDaily) || maxDaily <= 0 || maxDaily > 100) {
      setError("Batas rugi harian harus antara 0.1% hingga 100%.");
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        initial_balance: balance,
        account_type: accountType,
        default_risk_pct: defaultRisk,
        max_daily_loss_pct: maxDaily,
      });
      setSavedMsg("Profil risiko berhasil disimpan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan profil risiko."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-[clamp(1.25rem,2vw,1.5rem)] font-semibold leading-tight text-[#F0F4F8]">
          Profil Risiko & Pengaturan Akun
        </h1>
        <p className="mt-1 text-sm text-[#9AA7B8]">
          Nilai ini otomatis mengisi Kalkulator Risiko dan menjadi batas Daily
          Drawdown Guard.
        </p>
      </div>

      {/* Status Penyimpanan (jujur tentang Supabase vs Lokal) */}
      <div className="flex items-start gap-3 rounded-[10px] border border-[#2A3340] bg-[#171C23] p-4 text-sm">
        {storageMode === "supabase" && user ? (
          <>
            <Database
              className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-[#F0F4F8]">
                Tersinkronisasi ke Supabase ({user.email})
              </p>
              <p className="mt-0.5 text-xs text-[#9AA7B8]">
                Data profil dan jurnal disimpan di PostgreSQL dengan perlindungan
                Row Level Security.
              </p>
            </div>
          </>
        ) : (
          <>
            <HardDrive
              className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A93C]"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium text-[#F0F4F8]">
                Mode Penyimpanan Lokal (Browser)
              </p>
              <p className="mt-0.5 text-xs text-[#9AA7B8]">
                {storageMode === "supabase"
                  ? "Anda belum masuk akun. Masuk melalui menu Akun untuk menyimpan ke Supabase."
                  : "Kredensial Supabase di .env.local belum diatur. Data saat ini tersimpan lokal di browser Anda."}
              </p>
            </div>
          </>
        )}
      </div>

      <section
        aria-labelledby="profile-form-heading"
        className="rounded-[10px] border border-[#2A3340] bg-[#171C23] p-5"
      >
        <h2
          id="profile-form-heading"
          className="text-base font-semibold text-[#F0F4F8]"
        >
          Aturan Manajemen Risiko
        </h2>

        {loading ? (
          <p className="mt-4 text-sm text-[#9AA7B8]">Memuat profil risiko...</p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-[6px] border border-[#F87171]/60 bg-[#F87171]/10 px-3 py-2.5 text-sm text-[#F87171]"
              >
                {error}
              </div>
            )}

            {savedMsg && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[6px] border border-[#34D399]/50 bg-[#34D399]/10 px-3 py-2.5 text-sm text-[#34D399]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{savedMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="settings-balance"
                className="block text-sm font-medium text-[#F0F4F8]"
              >
                Modal Awal ({accountType === "cent" ? "USC" : "$"})
              </label>
              <input
                id="settings-balance"
                type="text"
                inputMode="decimal"
                value={balanceStr}
                onChange={(e) => setBalanceStr(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-[#F0F4F8]">
                Tipe Akun Default
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "standard", label: "Standard ($)" },
                    { value: "cent", label: "Cent (USC)" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={accountType === opt.value}
                    onClick={() => setAccountType(opt.value)}
                    className={`min-h-[44px] rounded-[6px] border text-sm font-medium ${
                      accountType === opt.value
                        ? "border-[#E5A93C] bg-[#E5A93C]/15 text-[#F0F4F8]"
                        : "border-[#64748B] bg-[#1F2630] text-[#9AA7B8]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="settings-risk"
                  className="block text-sm font-medium text-[#F0F4F8]"
                >
                  Risiko Default per Trade (%)
                </label>
                <input
                  id="settings-risk"
                  type="text"
                  inputMode="decimal"
                  value={defaultRiskStr}
                  onChange={(e) => setDefaultRiskStr(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                />
                <p className="mt-1 text-xs text-[#8796AA]">
                  Disarankan di bawah 2% per transaksi.
                </p>
              </div>
              <div>
                <label
                  htmlFor="settings-max-dd"
                  className="block text-sm font-medium text-[#F0F4F8]"
                >
                  Batas Rugi Harian Maksimal (%)
                </label>
                <input
                  id="settings-max-dd"
                  type="text"
                  inputMode="decimal"
                  value={maxDailyLossStr}
                  onChange={(e) => setMaxDailyLossStr(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 font-mono text-sm text-[#F0F4F8] tabular-nums"
                />
                <p className="mt-1 text-xs text-[#8796AA]">
                  Dipantau oleh Daily Drawdown Guard.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-[6px] bg-[#E5A93C] px-5 text-sm font-semibold text-[#0F1216] hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Profil Risiko"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
