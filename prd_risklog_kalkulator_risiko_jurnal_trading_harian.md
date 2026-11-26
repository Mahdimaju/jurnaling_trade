# Product Requirements Document (PRD): RiskLog — Kalkulator Risiko & Jurnal Trading Harian

| Atribut | Detail |
|---|---|
| **Nama Produk (Sementara)** | RiskLog — Risk Calculator & Daily Trading Journal |
| **Versi** | MVP 1.0 (Sprint 7 Hari) |
| **Platform** | Aplikasi Web Responsif (Desktop & Mobile Browser) |
| **Rekomendasi Tech Stack** | Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Auth, PostgreSQL, Storage), Recharts |
| **Tanggal Dokumen** | 26 November 2026 |

---

## 1. Latar Belakang & Tujuan Produk

### Masalah yang Diselesaikan
* **Kesalahan kalkulasi di bawah tekanan pasar:** Menghitung ukuran lot secara manual saat volatilitas tinggi sering memicu ukuran posisi berlebih (*overlot*) atau keterlambatan eksekusi.
* **Alur kerja terputus:** Alat hitung risiko dan buku catatan trading biasanya terpisah di aplikasi berbeda, sehingga trader sering melewatkan pencatatan transaksi.
* **Minimnya konteks evaluasi:** Catatan standar jarang merekam kondisi psikologis maupun sentimen rilis berita ekonomi makro, padahal keduanya kerap menjadi pemicu kerugian berulang.

### Tujuan MVP
Menyediakan satu aplikasi web terpadu yang memangkas alur **Hitung Risiko -> Eksekusi -> Catat Jurnal -> Evaluasi Harian** menjadi kurang dari 60 detik per transaksi.

### Metrik Keberhasilan (Success Metrics)
* Waktu hitung lot hingga tersimpan ke jurnal di bawah 30 detik.
* Seluruh perhitungan ukuran lot dan *Risk-to-Reward* (R:R) akurat sesuai spesifikasi instrumen (Forex & Gold) tanpa *page reload*.
* Pengguna dapat memantau batas kerugian harian (*daily drawdown*) dan kurva ekuitas secara langsung di satu layar.

---

## 2. Target Pengguna & Alur Utama

### Target Pengguna
*Retail day trader* dan *scalper* pada instrumen Forex maupun komoditas (seperti XAUUSD) yang membutuhkan disiplin manajemen risiko ketat serta pencatatan performa rutin.

### Alur Pengguna Inti (Core User Flow)
1. **Atur Profil Risiko:** Pengguna memasukkan saldo modal awal, persentase risiko standar per transaksi (misal 1%), dan batas kerugian harian maksimal (misal 3%).
2. **Hitung Posisi:** Sebelum membuka posisi di terminal trading, pengguna memilih instrumen, memasukkan harga *Entry*, *Stop Loss (SL)*, dan *Take Profit (TP)*.
3. **Validasi Risiko:** Sistem menampilkan rekomendasi ukuran lot, nominal risiko, rasio R:R, serta peringatan visual jika risiko melewati ambang batas aman.
4. **Simpan Instan ke Jurnal:** Pengguna menekan tombol **"Catat ke Jurnal"**; data kalkulasi otomatis mengisi formulir jurnal dengan status *Planned/Running*.
5. **Tutup & Evaluasi:** Setelah posisi ditutup, pengguna memperbarui status (*Win/Loss/Breakeven*), menambahkan tag berita ekonomi atau kondisi emosi, serta meninjau grafik performa di dashboard.

---

## 3. Ruang Lingkup Fitur (Scope)

| Kategori | Masuk MVP (Minggu 1) | Di Luar MVP (Fase 2) |
|---|---|---|
| **Kalkulator** | Hitung lot otomatis (XAUUSD, Major Pairs, Custom), dukungan akun Standard & Cent, hitung R:R, peringatan *over-risk*. | Integrasi harga pasar *live* via WebSocket broker. |
| **Jurnal** | CRUD transaksi, pengisian otomatis dari kalkulator, tag sesi pasar, tag berita ekonomi, kondisi psikologis, unggah 1 gambar chart. | Impor otomatis riwayat transaksi dari file HTML/CSV MetaTrader 5. |
| **Analitik** | Kartu ringkasan (Win Rate, Net PnL, Profit Factor, Avg R:R), grafik *Equity Curve*, indikator *Daily Drawdown*. | Analisis berbasis AI untuk pola kesalahan otomatis. |
| **Akun** | Login/Register (Supabase Auth) + pengaturan profil risiko & tema *Dark Mode*. | Manajemen multi-portofolio/multi-akun trading sekaligus. |

---

## 4. Persyaratan Fungsional (Functional Requirements)

### Modul A: Kalkulator Risiko & Ukuran Lot
* **FR-A1 (Input Parameter):** Mendukung input Saldo Akun, Risiko (pilihan mode Persentase `%` atau Nominal Uang `$`), Instrumen (Preset: `XAUUSD`, `EURUSD`, `GBPUSD`, `USDJPY`, serta opsi `Custom`), Tipe Akun (`Standard` dan `Cent`), Harga *Entry*, *Stop Loss*, dan *Take Profit*.
* **FR-A2 (Mode Input Jarak):** Menyediakan tombol alih (*toggle*) antara input **Harga Spesifik** (Entry/SL/TP) atau **Jarak Pips langsung**.
* **FR-A3 (Output Real-Time):** Menampilkan Ukuran Lot (hingga 2 desimal), Nominal Risiko (`$`), Potensi Profit (`$`), Jarak SL & TP (dalam Pips/Points), dan Rasio R:R (format `1 : X`).
* **FR-A4 (Guardrail Risiko):** Menampilkan lencana peringatan berwarna kuning jika risiko di antara 2% hingga 3%, dan merah jika melebihi 3% atau melampaui sisa kuota *daily drawdown*.
* **FR-A5 (Integrasi Jurnal):** Tombol **"Kirim ke Jurnal"** membawa seluruh parameter angka ke formulir transaksi baru tanpa mengetik ulang.

### Modul B: Jurnal Trading Harian
* **FR-B1 (Formulir Entri):** Mencakup field Tanggal/Waktu, Instrumen, Arah (`BUY`/`SELL`), Lot, Entry, SL, TP, Hasil Akhir (`Planned`, `Running`, `Win`, `Loss`, `Breakeven`), dan PnL Aktual (`$`).
* **FR-B2 (Konteks Pasar & Psikologi):**
  * **Sesi Pasar:** Asian, London, New York, Overlap.
  * **Tag Berita (High-Impact):** Pilihan cepat seperti `Tanpa Berita`, `US CPI`, `NFP`, `FOMC`, `Retail Sales`, `Lainnya`.
  * **Psikologi:** Pilihan kondisi seperti `Disiplin`, `FOMO`, `Revenge`, `Ragu`, `Terlalu Cepat Close`.
  * **Catatan & Bukti Visual:** Kolom teks untuk alasan entry/evaluasi serta unggah gambar *screenshot* chart (maksimal 2 MB) atau tempel tautan gambar TradingView.
* **FR-B3 (Daftar & Filter):** Tabel riwayat transaksi dengan fitur pencarian dan filter berdasarkan Instrumen, Status Hasil, Tag Berita, serta rentang tanggal.

### Modul C: Dashboard Analitik & Pelacak Harian
* **FR-C1 (Ringkasan KPI):** Menampilkan total transaksi, *Win Rate* (%), Total PnL (`$` dan `%`), *Profit Factor*, dan rata-rata R:R.
* **FR-C2 (Daily Drawdown Guard):** Bilah progres (*progress bar*) khusus hari ini yang membandingkan akumulasi kerugian harian terhadap batas maksimal pengguna.
* **FR-C3 (Visualisasi):** Grafik garis *Equity Curve* (perubahan saldo dari waktu ke waktu) dan grafik batang sederhana performa berdasarkan sesi pasar atau tag berita.

---

## 5. Spesifikasi Logika Kalkulasi

Agar kalkulasi presisi di berbagai tipe broker tanpa terpengaruh perbedaan definisi jumlah desimal (2 digit vs 3 digit pada emas), perhitungan menggunakan pendekatan **selisih harga absolut** dan **ukuran kontrak (*contract size*)**:

1. **Nominal Risiko:**
   $$\text{Risiko Uang} = \text{Saldo Akun} \times \frac{\text{Persentase Risiko}}{100}$$

2. **Ukuran Lot (Pair dengan mata uang kuotasi USD, seperti XAUUSD, EURUSD, GBPUSD):**
   $$\text{Ukuran Lot} = \frac{\text{Risiko Uang}}{|\text{Entry} - \text{SL}| \times \text{Contract Size}}$$
   * **XAUUSD (Standard):** $\text{Contract Size} = 100$ (pergerakan harga `$1.00` bernilai `$100` per `1.00` lot).
   * **Forex Major XXX/USD (Standard):** $\text{Contract Size} = 100.000$.
   * **Akun Cent (misal XAUUSDc):** Sesuaikan satuan saldo ke USC atau bagi faktor pengali standar dengan 100 (disediakan opsi pengali di konfigurasi instrumen).

3. **Ukuran Lot (Pair USD/JPY):**
   $$\text{Ukuran Lot} = \frac{\text{Risiko Uang} \times \text{Harga Entry}}{|\text{Entry} - \text{SL}| \times 100.000}$$

4. **Rasio Risk-to-Reward (R:R):**
   $$\text{R:R} = \frac{|\text{TP} - \text{Entry}|}{|\text{Entry} - \text{SL}|}$$

5. **Profit Factor:**
   $$\text{Profit Factor} = \frac{\text{Total Gross Profit}}{|\text{Total Gross Loss}|}$$

---

## 6. Skema Database (PostgreSQL / Supabase)

### Tabel `trading_profiles`
Menyimpan preferensi manajemen risiko tiap pengguna.

| Kolom | Tipe Data | Keterangan |
|---|---|---|
| `id` | `uuid` (PK, FK ke `auth.users`) | ID unik pengguna |
| `initial_balance` | `numeric(12,2)` | Modal awal (default: `1000.00`) |
| `account_type` | `text` | `'standard'` atau `'cent'` |
| `default_risk_pct` | `numeric(4,2)` | Risiko default per trade (default: `1.00`) |
| `max_daily_loss_pct` | `numeric(4,2)` | Batas rugi harian (default: `3.00`) |
| `updated_at` | `timestamptz` | Waktu pembaruan terakhir |

### Tabel `trades`
Menyimpan seluruh catatan jurnal dan hasil eksekusi.

| Kolom | Tipe Data | Keterangan |
|---|---|---|
| `id` | `uuid` (PK) | ID unik transaksi |
| `user_id` | `uuid` (FK ke `auth.users`) | Pemilik catatan |
| `instrument` | `text` | Contoh: `'XAUUSD'`, `'EURUSD'` |
| `direction` | `text` | `'BUY'` atau `'SELL'` |
| `entry_price` | `numeric(12,5)` | Harga masuk |
| `stop_loss` | `numeric(12,5)` | Harga batas rugi |
| `take_profit` | `numeric(12,5)` | Harga target profit |
| `lot_size` | `numeric(8,2)` | Ukuran lot tereksekusi |
| `risk_amount` | `numeric(12,2)` | Risiko awal dalam satuan akun |
| `rr_ratio` | `numeric(6,2)` | Rasio R:R terencana |
| `status` | `text` | `'planned'`, `'running'`, `'win'`, `'loss'`, `'breakeven'` |
| `pnl_amount` | `numeric(12,2)` | Profit/Loss aktual setelah close (nullable) |
| `session` | `text` | `'asian'`, `'london'`, `'new_york'`, `'overlap'` |
| `news_tag` | `text` | `'none'`, `'cpi'`, `'nfp'`, `'fomc'`, `'retail_sales'`, `'other'` |
| `emotion_tag` | `text` | `'disciplined'`, `'fomo'`, `'revenge'`, `'hesitant'` |
| `notes` | `text` | Catatan setup dan evaluasi |
| `chart_image_url` | `text` | URL gambar dari Supabase Storage atau tautan eksternal |
| `traded_at` | `timestamptz` | Waktu transaksi dibuka |
| `created_at` | `timestamptz` | Waktu catatan dibuat |

---

## 7. Persyaratan Non-Fungsional (NFR)

* **Kecepatan Respons:** Kalkulasi lot dan pembaruan status R:R berjalan 100% di sisi klien (*client-side*) dengan waktu respons di bawah 50 ms.
* **Antarmuka Ramah Mata (*Dark Mode First*):** Menggunakan latar gelap berkontras terukur (misal palet *slate/zinc*) agar nyaman diletakkan berdampingan dengan jendela grafik pasar.
* **Responsivitas Mobile:** Input kalkulator menggunakan `inputMode="decimal"` agar papan ketik angka muncul otomatis di ponsel saat transaksi cepat.
* **Keamanan Data:** Mengaktifkan *Row Level Security (RLS)* di Supabase sehingga pengguna hanya dapat membaca, mengubah, dan menghapus baris data dengan `user_id` miliknya sendiri.

---

## 8. Rencana Eksekusi 7 Hari (27 Nov – 3 Des 2026)

| Hari | Fokus | Target Output |
|---|---|---|
| **Hari 1 (27 Nov)** | Setup & Fondasi | Inisialisasi Next.js + Tailwind, setup proyek Supabase, jalankan migrasi SQL & kebijakan RLS. |
| **Hari 2 (28 Nov)** | Logika & UI Kalkulator | Fungsi utilitas kalkulasi lot (unit test untuk XAUUSD, EURUSD, USDJPY, Cent) dan halaman kalkulator interaktif. |
| **Hari 3 (29 Nov)** | Autentikasi & Profil | Halaman Login/Register, halaman pengaturan saldo & batas risiko harian. |
| **Hari 4 (30 Nov)** | Jurnal CRUD | Form pencatatan, tombol "Kirim ke Jurnal" dari kalkulator, tabel riwayat, serta fitur edit/hapus transaksi. |
| **Hari 5 (1 Des)** | Filter & Unggah Chart | Integrasi filter riwayat (pair, status, tag berita) serta unggah *screenshot* chart ke Supabase Storage. |
| **Hari 6 (2 Des)** | Dashboard Analitik | Kartu KPI (Win Rate, Profit Factor, PnL), bilah *Daily Drawdown Guard*, dan grafik *Equity Curve*. |
| **Hari 7 (3 Des)** | Uji Coba & Deploy | Pengujian skenario nyata (desktop & mobile), perbaikan bug tampilan, *deploy* ke Vercel. |