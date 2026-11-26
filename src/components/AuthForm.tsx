"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) {
      setError("Email dan password wajib diisi.");
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }

    const sb = getSupabaseBrowserClient();
    if (!sb) {
      setError(
        "Supabase belum dikonfigurasi di .env.local. Anda tetap dapat langsung memakai RiskLog dalam Mode Lokal."
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error: authErr } = await sb.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        router.push("/");
        router.refresh();
      } else {
        const { error: authErr } = await sb.auth.signUp({
          email: email.trim(),
          password,
        });
        if (authErr) throw authErr;
        setInfo(
          "Pendaftaran berhasil. Silakan cek email verifikasi (jika aktif) atau langsung masuk."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Terjadi kesalahan autentikasi."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0F1216] px-4 py-8">
      <div className="w-full max-w-[420px] rounded-[10px] border border-[#2A3340] bg-[#171C23] p-6">
        <div className="flex items-center gap-2 text-base font-semibold text-[#F0F4F8]">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#E5A93C]"
          />
          <span>RiskLog</span>
        </div>

        <h1 className="mt-4 text-xl font-semibold text-[#F0F4F8]">
          {mode === "login" ? "Masuk ke RiskLog" : "Buat Akun RiskLog"}
        </h1>
        <p className="mt-1 text-sm text-[#9AA7B8]">
          Kalkulator ukuran lot, batas rugi harian, dan jurnal trading harian.
        </p>

        {!configured && (
          <div className="mt-4 rounded-[6px] border border-[#FBBF24]/50 bg-[#FBBF24]/10 p-3 text-xs text-[#FBBF24]">
            Konfigurasi Supabase di <code>.env.local</code> belum diisi. Anda
            dapat langsung menggunakan aplikasi dalam mode penyimpanan lokal.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-[6px] border border-[#F87171]/60 bg-[#F87171]/10 px-3 py-2.5 text-sm text-[#F87171]"
            >
              {error}
            </div>
          )}

          {info && (
            <div
              role="status"
              className="rounded-[6px] border border-[#34D399]/50 bg-[#34D399]/10 px-3 py-2.5 text-sm text-[#34D399]"
            >
              {info}
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-sm font-medium text-[#F0F4F8]"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8] placeholder:text-[#8796AA]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-[#F0F4F8]"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-sm text-[#F0F4F8] placeholder:text-[#8796AA]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] w-full rounded-[6px] bg-[#E5A93C] px-4 text-sm font-semibold text-[#0F1216] hover:opacity-90 disabled:opacity-50"
          >
            {loading
              ? "Memproses..."
              : mode === "login"
                ? "Masuk ke RiskLog"
                : "Buat Akun"}
          </button>
        </form>

        <div className="mt-5 flex flex-col gap-2 border-t border-[#2A3340] pt-4 text-center text-sm text-[#9AA7B8]">
          {mode === "login" ? (
            <p>
              Belum punya akun?{" "}
              <Link
                href="/register"
                className="font-medium text-[#E5A93C] hover:underline"
              >
                Daftar sekarang
              </Link>
            </p>
          ) : (
            <p>
              Sudah punya akun?{" "}
              <Link
                href="/login"
                className="font-medium text-[#E5A93C] hover:underline"
              >
                Masuk
              </Link>
            </p>
          )}
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-[6px] border border-[#64748B] bg-[#1F2630] px-3 text-xs font-medium text-[#F0F4F8] hover:border-[#E5A93C]"
          >
            Lanjut ke Kalkulator (Mode Lokal)
          </Link>
        </div>
      </div>
    </main>
  );
}
