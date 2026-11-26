# Design Direction: RiskLog

Dokumen ini menjadi panduan arah desain untuk aplikasi web **RiskLog** (Kalkulator Risiko & Jurnal Trading Harian, MVP 1.0) sesuai [prd_risklog_kalkulator_risiko_jurnal_trading_harian.md](./prd_risklog_kalkulator_risiko_jurnal_trading_harian.md).

---

## 1. Design Read & Identitas Produk

> Reading this as: alat kerja finansial harian (kalkulator posisi, jurnal transaksi, dan pelacak drawdown) untuk retail day trader dan scalper Forex/XAUUSD, dengan gaya instrumen presisi gelap yang tenang, dial `ENERGY 1 / RHYTHM 2 / MOTION 1`.

- **Dial:** `ENERGY 1 / RHYTHM 2 / MOTION 1`
  - **ENERGY 1 (Calm):** Antarmuka tenang dan fungsional karena dipakai di bawah tekanan volatilitas pasar, berdampingan langsung dengan jendela grafik harga (TradingView atau MetaTrader 5).
  - **RHYTHM 2 (Balanced):** Konsisten pada struktur navigasi dan tipografi, tetapi komposisi tiap layar berbeda sesuai keputusan utama yang diambil trader di layar tersebut.
  - **MOTION 1 (Hover & state feedback only):** Tidak ada animasi dekoratif, parallax, atau loop. Hanya transisi state singkat (`<= 150 ms`) untuk fokus input, perubahan toggle, dan umpan balik klik.
- **Kepribadian Visual:** Presisi, langsung ke angka, tanpa ornamen pemasaran. Fokus pada kecepatan alur *Hitung Risiko -> Eksekusi -> Catat Jurnal -> Evaluasi Harian* di bawah 60 detik.
- **Levers (Penjaga Karakter):**
  - **Satu focal point per layar:** Setiap layar hanya memiliki satu area dominan (misalnya angka Ukuran Lot di Kalkulator, bilah Daily Drawdown Guard di Analitik).
  - **Satu aksen terukur:** Warna emas bullion (`#E5A93C`) dipakai khusus pada tombol aksi primer, indikator navigasi aktif, dan focus ring.
  - **Motif identitas:** Angka instrumen dengan `tabular-nums` dan garis pembatas tipis terstruktur layaknya instrumen ukur mekanis, tanpa efek neon atau grid latar belakang.
  - **Whitespace sebagai struktur:** Jarak antar grup input dan panel hasil memisahkan zona "isi parameter" dari zona "keputusan eksekusi".
- **Aset Visual & Placeholder (R-23):**
  - Logo sementara menggunakan wordmark teks `RiskLog` dalam bobot SemiBold (placeholder `[LOGO]` hingga pemilik produk menentukan logo final).
  - Tidak ada avatar/foto profil buatan, tidak ada statistik fiktif, dan tidak ada ilustrasi dekoratif.

---

## 2. Sistem Warna & Verifikasi Kontras (Dark Mode First)

### Alasan Tema Gelap (R-21)
RiskLog menggunakan **Dark Mode** sebagai tema tunggal pada MVP 1.0 karena pengguna membukanya berdampingan dengan chart trading bertema gelap dalam sesi panjang. Latar grafit gelap (`#0F1216`) dipilih menggantikan hitam murni (`#000000`) untuk mengurangi efek silau teks (*halation*). Jika toggle Light Mode ditambahkan pada fase berikutnya, seluruh pasangan warna wajib diverifikasi ulang memenuhi WCAG AA.

### Palet Aktif (2 Warna Inti Netral + 1 Aksen + Semantik Fungsional)

| Peran | Token CSS | Hex | Penggunaan |
|---|---|---|---|
| Canvas utama | `--bg-canvas` | `#0F1216` | Latar belakang halaman utama |
| Permukaan panel | `--bg-surface` | `#171C23` | Panel kalkulator, kartu KPI, wadah tabel |
| Permukaan input | `--bg-input` | `#1F2630` | Kolom input, dropdown, toggle track |
| Border halus | `--border-subtle` | `#2A3340` | Pemisah baris tabel dan garis struktur non-interaktif |
| Border kontrol | `--border-control` | `#64748B` | Batas input, tombol sekunder, checkbox (kontras >= 3:1) |
| Teks primer | `--text-primary` | `#F0F4F8` | Judul, angka utama, label input, isi tabel |
| Teks sekunder | `--text-secondary` | `#9AA7B8` | Subjudul, keterangan satuan, metadata transaksi |
| Teks tersier | `--text-muted` | `#8796AA` | Placeholder input, timestamp sekunder |
| Aksen primer | `--accent-gold` | `#E5A93C` | Tombol primer ("Catat ke Jurnal"), penanda nav aktif, focus ring |
| Teks di atas aksen | `--accent-ink` | `#0F1216` | Label tombol primer di atas `#E5A93C` |
| Status aman / Win / BUY | `--status-safe` | `#34D399` | Hasil Win, risiko aman (< 2%), label BUY |
| Status waspada (2% sampai 3%) | `--status-warn` | `#FBBF24` | Lencana guardrail risiko 2% sampai 3% |
| Status bahaya / Loss / SELL | `--status-danger` | `#F87171` | Risiko > 3%, melampaui daily drawdown, hasil Loss, label SELL |

### Bukti Verifikasi Kontras WCAG AA (R-25)
Seluruh pasangan warna di bawah telah dihitung secara matematis terhadap standar WCAG 2.x (minimal `4.5:1` untuk teks normal, `3.0:1` untuk teks besar 18px+ dan batas komponen non-teks):

| Pasangan Warna | Rasio | Status |
|---|---|---|
| `#F0F4F8` di atas `#0F1216` (teks primer pada canvas) | `16.99:1` | PASS (Normal & Besar) |
| `#F0F4F8` di atas `#171C23` (teks primer pada panel) | `15.49:1` | PASS (Normal & Besar) |
| `#F0F4F8` di atas `#1F2630` (teks input) | `13.79:1` | PASS (Normal & Besar) |
| `#9AA7B8` di atas `#0F1216` (teks sekunder pada canvas) | `7.68:1` | PASS (Normal & Besar) |
| `#9AA7B8` di atas `#171C23` (teks sekunder pada panel) | `7.00:1` | PASS (Normal & Besar) |
| `#9AA7B8` di atas `#1F2630` (label dalam input) | `6.24:1` | PASS (Normal & Besar) |
| `#8796AA` di atas `#171C23` (teks tersier pada panel) | `5.68:1` | PASS (Normal & Besar) |
| `#0F1216` di atas `#E5A93C` (teks tombol aksen) | `9.01:1` | PASS (Normal & Besar) |
| `#E5A93C` di atas `#171C23` (teks aksen pada panel) | `8.21:1` | PASS (Normal & Besar) |
| `#34D399` di atas `#171C23` (status aman / Win) | `8.90:1` | PASS (Normal & Besar) |
| `#FBBF24` di atas `#171C23` (status waspada) | `10.25:1` | PASS (Normal & Besar) |
| `#F87171` di atas `#171C23` (status bahaya / Loss) | `6.19:1` | PASS (Normal & Besar) |
| `#64748B` di atas `#1F2630` (batas input interaktif) | `3.20:1` | PASS (Non-teks >= 3:1) |
| `#E5A93C` di atas `#0F1216` (focus ring pada canvas) | `9.01:1` | PASS (Non-teks >= 3:1) |
| `#E5A93C` di atas `#1F2630` (focus ring pada input) | `7.31:1` | PASS (Non-teks >= 3:1) |

> **Aturan non-warna:** Setiap status guardrail (`Aman`, `Waspada 2% sampai 3%`, `Over-Risk > 3%`) serta arah (`BUY` / `SELL`) dan hasil (`Win` / `Loss` / `Breakeven`) wajib menampilkan label teks dan/atau ikon pendamping, tidak pernah warna saja.

---

## 3. Tipografi

- **UI Sans:** `IBM Plex Sans` (400, 500, 600). Dipilih karena karakter hurufnya terbuka dan tegas pada layar gelap berukuran kecil, dirancang untuk antarmuka teknis dan pembacaan data cepat, bukan default generik.
- **Angka & Harga:** `IBM Plex Mono` (500, 600) dengan `font-variant-numeric: tabular-nums`. Dipakai khusus untuk angka kalkulator (Ukuran Lot, Entry, SL, TP, Pips, R:R, PnL, saldo). Dilarang memakai font monospace untuk judul halaman atau teks paragraf dekoratif (R-06).

### Skala Tipografi Responsif
Menggunakan `clamp()` dan satuan `rem` agar teks dapat di-zoom hingga 200% tanpa terpotong (WCAG 1.4.4):

| Peran | Ukuran | Bobot | Line-height | Penggunaan |
|---|---|---|---|---|
| Angka Focal (Lot Size) | `clamp(2rem, 4vw, 2.75rem)` | 600 (Mono) | `1.1` | Output utama Ukuran Lot di Kalkulator |
| Page Heading (`h1`) | `clamp(1.25rem, 2vw, 1.5rem)` | 600 (Sans) | `1.3` | Satu `<h1>` per halaman |
| Section Heading (`h2`) | `1rem` (`16px`) | 600 (Sans) | `1.4` | Judul panel dan grafik |
| Body & Input | `0.9375rem` (`15px`) | 400 (Sans) | `1.5` | Label form, catatan jurnal, isi tabel |
| Angka Tabel & KPI | `0.9375rem` sampai `1.25rem` | 500-600 (Mono) | `1.3` | Nilai PnL, Win Rate, R:R, Lot di tabel |
| Meta & Caption | `0.8125rem` (`13px`) | 400 (Sans) | `1.4` | Timestamp, satuan pips, teks bantuan form |

---

## 4. Bentuk, Elevasi, Spasi, & Dosis Teknik

- **Border Radius (R-11):**
  - Panel dan kartu: `10px`
  - Input, tombol, dan tab segmentasi: `6px`
  - Lencana status (guardrail, tag berita, psikologi): `4px` (kotak bersudut lembut, bukan kapsul pill penuh agar mudah dibedakan dari tombol)
- **Elevasi & Shadow (R-12):** Sebagian besar panel duduk rata menggunakan perbedaan permukaan (`#0F1216` -> `#171C23`) dan border `1px solid #2A3340`. Shadow hanya digunakan pada elemen melayang (modal detail jurnal, dropdown select, toast notifikasi) dengan `0 12px 28px rgba(0, 0, 0, 0.45)`.
- **Glassmorphism & Glow (R-10, R-13):** Tidak digunakan sebagai karakter utama. Tidak ada efek glow pada kartu, tombol, atau badge.
- **Latar Belakang (R-07):** Polos (`#0F1216`) tanpa pola grid, titik, atau gradasi dekoratif agar angka harga dan grafik mudah dipindai.
- **Ikon (R-04):** Menggunakan `lucide-react` secara selektif hanya untuk ikon fungsional yang mewakili aksi nyata (kalkulator, buku jurnal, grafik garis, pengaturan, unggah gambar, peringatan, hapus, edit) dengan ketebalan stroke `1.75px` ukuran `16px` sampai `18px`. Dilarang memakai ikon AI generik (sparkle, bintang, petir, robot) dan dilarang memakai emoji dalam UI.
- **Skala Spasi:**
  - Desktop: padding halaman `24px`, padding panel `20px`, gap antar panel `20px`.
  - Mobile: padding halaman `16px`, padding panel `16px`, gap antar panel `12px`, dengan `padding-bottom: 84px` agar konten terbawah tidak tertutup bottom navigation bar.

---

## 5. Arsitektur Navigasi & Breakpoint Responsif

### Tujuan Navigasi Nyata (R-24)
Hanya empat menu utama yang benar-benar ada di ruang lingkup MVP 1.0 PRD, ditambah menu akun:
1. **Kalkulator** (`/`)
2. **Jurnal** (`/journal`)
3. **Analitik** (`/analytics`)
4. **Profil Risiko** (`/settings`)
5. **Keluar / Masuk** (di bagian bawah rail desktop atau header mobile)

Tidak ada tautan ke halaman yang belum dibuat (tidak ada FAQ, Tentang, Harga, atau menu kosong).

### Tiga State Breakpoint (antislop-layoutmobile)

| Rentang Lebar | Pola Navigasi | Pola Layout Konten |
|---|---|---|
| **Mobile (`< 640px`)** | Top header ringkas (`52px`, logo `RiskLog` + status akun) + Fixed Bottom Navigation Bar (`64px` + `env(safe-area-inset-bottom)`) berisi 4 tab utama dengan ikon + label teks. | 1 kolom vertikal. Di layar Kalkulator, ringkasan hasil (Lot Size + Guardrail + tombol `Catat ke Jurnal`) diletakkan pada kartu ringkas yang mudah dijangkau tanpa menumpuk di bawah keyboard. |
| **Tablet (`640px` sampai `1023px`)** | Top navigation bar horizontal terstruktur dengan 4 tab utama yang pas dalam satu baris, tap target >= `44px`. | Grid 2 kolom adaptif untuk kartu KPI dan form input; tabel jurnal menampilkan kolom prioritas dengan tombol detail. |
| **Desktop (`>= 1024px`)** | Left navigation rail ramping (`220px`, bisa di-collapse menjadi `64px` dengan tombol `<button aria-expanded>`). Penanda aktif memakai latar `#1F2630`, bilah kiri tipis `3px` berwarna `#E5A93C` (penanda state aktif, bukan dekorasi), dan teks `#F0F4F8` bobot 600. | Layout konten maksimal `1200px` rata kiri-tengah dengan komposisi khusus per layar. |

### Aturan Mobile & Tap Target (R-03)
- Seluruh tombol, tab, chip pilihan cepat (sesi, berita, psikologi), dan input memiliki tinggi minimal `44px` dengan jarak antar target minimal `8px`.
- Semua input numerik (`Saldo`, `Risiko`, `Entry`, `Stop Loss`, `Take Profit`, `Jarak Pips`, `PnL`) wajib memakai `inputMode="decimal"` dan `type="text"` (atau validasi desimal yang aman terhadap koma/titik) agar papan ketik angka muncul otomatis di ponsel.
- Tidak boleh ada horizontal overflow pada seluruh halaman; elemen tabel panjang di mobile berubah menjadi daftar kartu transaksi.
- Saat input fokus di mobile, container scroll memberi ruang bawah cukup agar tombol submit tidak tertutup keyboard layar.

---

## 6. Spesifikasi Desain Per Layar

Setiap layar dirancang berdasarkan satu keputusan utama pengguna, bukan template dashboard generik.

### Layar A: Kalkulator Risiko & Ukuran Lot (`/`)
- **Keputusan pengguna:** *"Berapa ukuran lot yang aman untuk setup ini, berapa R:R-nya, dan apakah masih dalam batas kerugian harian?"*
- **Komposisi Desktop (`>= 1024px`):** Split-pane asimetris `58%` (Kiri: Form Parameter) dan `42%` (Kanan: Panel Hasil Real-Time sticky).
- **Zona Kiri (Parameter Input, FR-A1 & FR-A2):**
  1. **Baris Instrumen & Akun:** Preset tombol cepat (`XAUUSD`, `EURUSD`, `GBPUSD`, `USDJPY`, `Custom`) + toggle Tipe Akun (`Standard` / `Cent`). Jika `Custom` dipilih, muncul input `Contract Size`.
  2. **Baris Modal & Risiko:** Input `Saldo Akun` (otomatis terisi dari profil risiko jika sudah login) + input `Risiko` dengan toggle satuan `%` atau `$`.
  3. **Mode Input Jarak (FR-A2):** Segmented control untuk beralih antara **Harga Spesifik** (`Entry`, `Stop Loss`, `Take Profit`) dan **Jarak Pips** (`Jarak SL (Pips)`, `Jarak TP (Pips)`).
- **Zona Kanan (Focal Point: Panel Hasil Real-Time, FR-A3 s.d. FR-A5):**
  1. **Output Utama:** Angka **Ukuran Lot** (`0.00` lot) ditampilkan paling besar dengan `IBM Plex Mono` dan tombol salin cepat (`Salin Lot`).
  2. **Lencana Guardrail Risiko (FR-A4):**
     - Risiko `< 2%` dan dalam kuota harian: teks + ikon ceklis (`#34D399`) *"Risiko dalam batas aman"*.
     - Risiko `2%` sampai `3%`: teks + ikon peringatan (`#FBBF24`) *"Risiko tinggi (2% sampai 3%)"*.
     - Risiko `> 3%` atau melebihi sisa kuota *daily drawdown*: teks + ikon bahaya (`#F87171`) *"Melebihi batas risiko aman"* atau *"Melebihi sisa batas rugi harian"*.
  3. **Rincian Angka (grid 2x2 ringkas):** `Nominal Risiko ($)`, `Potensi Profit ($)`, `Rasio R:R (1 : X)`, dan `Jarak SL / TP (Pips)`.
  4. **Aksi Primer (FR-A5):** Tombol lebar penuh berwarna `#E5A93C` dengan teks `#0F1216`: **"Catat ke Jurnal"**. Mengklik tombol ini membawa seluruh parameter angka ke formulir Jurnal baru tanpa mengetik ulang.

### Layar B: Jurnal Trading Harian (`/journal`)
- **Keputusan pengguna:** *"Transaksi mana yang masih berjalan, mana yang perlu ditutup/dievaluasi, dan konteks berita atau emosi apa yang memengaruhi hasilnya?"*
- **Header Aksi & Filter (FR-B3):**
  - Tombol primer **"Tambah Transaksi"** untuk entri manual langsung.
  - Bar filter fungsional: pencarian teks (instrumen/catatan), dropdown `Instrumen`, `Status` (`Planned`, `Running`, `Win`, `Loss`, `Breakeven`), `Tag Berita`, dan rentang tanggal (`Dari` / `Sampai`).
- **Daftar Transaksi:**
  - **Desktop:** Tabel padat yang mudah dipindai dengan kolom berbasis keputusan: `Waktu & Sesi`, `Instrumen & Arah`, `Lot & R:R`, `Status`, `PnL Aktual`, `Konteks (Berita & Psikologi)`, dan `Aksi` (Edit / Tutup Posisi / Hapus).
  - **Mobile:** Reflow menjadi daftar kartu transaksi; baris atas menampilkan `Instrumen`, `Arah`, `Status`, dan `PnL Aktual`; baris tengah menampilkan `Lot`, `R:R`, `Sesi`, serta tag berita/psikologi; baris bawah menyediakan tombol `Edit` dan `Hapus` dengan tap target `>= 44px`.
- **Formulir / Modal Entri & Evaluasi (FR-B1 & FR-B2):**
  - Terbuka sebagai panel samping (slide-over) di desktop atau halaman/sheet penuh di mobile, dapat ditutup dengan tombol `Tutup` maupun tombol `Escape`.
  - Field terstruktur: Tanggal/Waktu, Instrumen, Arah (`BUY` / `SELL`), Lot, Entry, SL, TP, Status Hasil, PnL Aktual (`$`).
  - Pilihan cepat (*chip selector* yang bisa dinavigasi keyboard):
    - **Sesi Pasar:** `Asian`, `London`, `New York`, `Overlap`
    - **Tag Berita:** `Tanpa Berita`, `US CPI`, `NFP`, `FOMC`, `Retail Sales`, `Lainnya`
    - **Psikologi:** `Disiplin`, `FOMO`, `Revenge`, `Ragu`, `Terlalu Cepat Close`
  - **Catatan & Bukti Visual:** Textarea alasan entry/evaluasi, ditambah pilihan unggah 1 gambar chart (maksimal 2 MB ke Supabase Storage, menampilkan pratinjau dengan `aspect-ratio: 16/9` agar tidak menyebabkan layout shift) atau tempel tautan gambar TradingView.

### Layar C: Dashboard Analitik & Pelacak Harian (`/analytics`)
- **Keputusan pengguna:** *"Berapa sisa kuota kerugian harian saya hari ini, dan apakah performa keseluruhan saya membaik?"*
- **Focal Point Teratas: Daily Drawdown Guard (FR-C2):**
  - Panel lebar penuh di bagian atas menampilkan akumulasi kerugian hari ini terhadap batas maksimal harian pengguna (misal `-$18.00 / -$30.00 (60% terpakai)`).
  - Bilah progres horizontal setinggi `12px` dengan warna semantik (`#34D399` aman, `#FBBF24` >= 70% terpakai, `#F87171` >= 100% tercapai) disertai teks status eksplisit.
- **Ringkasan KPI Berhierarki (FR-C1):**
  - Tidak memakai 4 kartu identik. Dua metrik utama (**Net PnL** dalam `$` dan `%`, serta **Win Rate %**) mendapat bobot visual lebih besar; tiga metrik pendukung (**Profit Factor**, **Rata-rata R:R**, dan **Total Transaksi**) tersusun sejajar dengan skala lebih ringkas.
  - Tidak ada angka fiktif atau persentase tren ("+12% minggu ini") jika tidak dihitung dari data transaksi nyata pengguna (R-17).
- **Visualisasi Grafik (FR-C3, Recharts):**
  - Setiap grafik membawa pertanyaan yang dijawabnya sebagai judul:
    1. **Equity Curve:** *"Perubahan Saldo Akun dari Waktu ke Waktu"* (grafik garis `#E5A93C` di atas sumbu netral dengan tooltip angka pasti saat hover dan tap).
    2. **Performa Konteks:** *"Total PnL Berdasarkan Sesi Pasar & Tag Berita"* (grafik batang dengan toggle tampilan `Sesi Pasar` / `Tag Berita`, warna `#34D399` untuk profit dan `#F87171` untuk rugi).

### Layar D: Profil Risiko & Autentikasi (`/settings`, `/login`, `/register`)
- **Autentikasi (`/login`, `/register`):** Kartu form terpusat `max-width: 420px`, tanpa sidebar, tanpa klaim pemasaran kosong. Hanya wordmark `RiskLog`, penjelasan singkat satu kalimat tentang fungsi aplikasi, field `Email` dan `Password` dengan `<label>` terlihat, serta tombol spesifik (`Masuk ke RiskLog` / `Buat Akun`).
- **Profil Risiko (`/settings`):** Form sederhana untuk mengatur `Modal Awal ($)`, `Tipe Akun` (`Standard` / `Cent`), `Risiko Default per Trade (%)`, dan `Batas Rugi Harian Maksimal (%)`, dengan tombol `Simpan Profil Risiko` dan notifikasi konfirmasi setelah tersimpan.

---

## 7. Standar State UI: Empty, Loading, & Error (R-27)

Setiap tampilan yang mengambil data dari Supabase wajib memiliki tiga state berikut dengan pesan penyebab dan langkah berikutnya:

| Tampilan | Empty State | Loading State | Error State |
|---|---|---|---|
| **Daftar Jurnal (awal)** | *"Belum ada catatan transaksi. Hitung setup pertama Anda di Kalkulator lalu klik Catat ke Jurnal."* + tombol `Buka Kalkulator`. | Skeleton baris tabel (5 baris) dengan tinggi identik baris asli dan teks `aria-live="polite"`: *"Memuat riwayat jurnal..."*. | *"Gagal memuat data jurnal dari server."* + tombol `Coba Lagi`. |
| **Daftar Jurnal (hasil filter kosong)** | *"Tidak ada transaksi yang cocok dengan filter saat ini."* + tombol `Reset Filter`. | Sama seperti di atas. | Sama seperti di atas. |
| **Dashboard Analitik** | *"Grafik ekuitas dan metrik performa muncul setelah minimal 1 transaksi berstatus Win, Loss, atau Breakeven."* + tombol `Catat Transaksi`. | Placeholder blok dengan tinggi tetap (mencegah CLS) + label *"Menghitung ringkasan performa..."*. | *"Data analitik tidak dapat dimuat. Periksa koneksi lalu coba lagi."* + tombol `Muat Ulang`. |
| **Unggah Screenshot Chart** | Area unggah bertuliskan *"Pilih gambar chart (PNG/JPG/WebP, maks. 2 MB) atau tempel tautan TradingView."* | Indikator progres teks *"Mengunggah gambar..."* dengan tombol simpan dinonaktifkan sementara. | Pesan spesifik di bawah input, misal *"Ukuran file melebihi batas 2 MB."* atau *"Gagal mengunggah gambar, silakan coba lagi."* |

---

## 8. Aksesibilitas, Interaksi, & Performa (R-32, R-39, R-40)

- **Kursor & Elemen Native (R-39):**
  - Atur `cursor: pointer` pada base layer CSS untuk semua elemen interaktif aktif (`a[href]`, `button:not(:disabled)`, `select`, `summary`, `label[for]`, `[role="button"]`, `[role="tab"]`), dan `cursor: not-allowed` untuk elemen `disabled`.
  - Aksi menggunakan `<button type="button">` atau `<button type="submit">`; navigasi menggunakan `<a href>` / `<Link href>`. Tidak ada `<div>` atau `<span>` yang dibuat bisa diklik.
- **Keyboard & Focus (R-32):**
  - Urutan `Tab` mengikuti urutan visual.
  - Seluruh elemen fokus menampilkan `:focus-visible` ring `2px solid #E5A93C` dengan `outline-offset: 2px` (tidak pernah `outline: none` tanpa pengganti).
  - Modal dan slide-over jurnal dapat ditutup dengan `Escape` dan mengembalikan fokus ke tombol pemicu.
- **Label & Semantik Dokumen (R-39):**
  - `<html lang="id">`, `<title>` unik per halaman (misal `Kalkulator Risiko | RiskLog`), landmark `<header>`, `<nav>`, `<main>`, satu `<h1>` per halaman tanpa melompati level heading.
  - Setiap tombol ikon-saja wajib memiliki `aria-label` dan ikon di dalamnya diberi `aria-hidden="true"`.
  - Setiap field form memiliki `<label htmlFor>` yang terlihat, bukan mengandalkan `placeholder` saja.
  - Hormati `@media (prefers-reduced-motion: reduce)` dengan mematikan seluruh transisi non-esensial.
- **Performa & Stabilitas Layout (R-40):**
  - Seluruh kalkulasi lot, pips, dan R:R berjalan 100% di sisi klien (`< 50 ms`) tanpa round-trip ke server.
  - Setiap gambar screenshot chart di jurnal wajib memiliki `width`/`height` atau container `aspect-ratio` tetap agar tidak memicu layout shift (CLS).
  - Tidak ada skrip pihak ketiga yang memblokir render di `<head>`.

---

## 9. Pedoman Copywriting (R-02, R-15, R-16, R-36)

- Bahasa Indonesia lugas, menggunakan istilah trading yang sudah akrab bagi trader Indonesia (`Entry`, `Stop Loss`, `Take Profit`, `Lot`, `Pips`, `Win Rate`, `Drawdown`, `Equity Curve`).
- **Dilarang** menggunakan karakter em dash (`—`) di seluruh teks antarmuka maupun dokumentasi. Gunakan koma, titik, titik dua, atau tanda kurung.
- **Dilarang** memakai buzzword pemasaran (seperti *Revolusioner*, *Seamless*, *Canggih*, *Bertenaga AI*) atau CTA generik (*Mulai Sekarang*, *Pelajari Lebih Lanjut*).
- Gunakan label tombol spesifik sesuai aksinya: `Catat ke Jurnal`, `Simpan Profil Risiko`, `Tutup Posisi`, `Unggah Screenshot Chart`, `Reset Filter`, `Salin Lot`.

---

## 10. Catatan Keputusan Desain (R-31)

| Keputusan | Alasan Satu Baris |
|---|---|
| **Latar `#0F1216` & panel `#171C23` (Dark Mode First)** | Mengurangi silau saat aplikasi dibuka berdampingan dengan chart gelap TradingView/MT5 dalam sesi trading panjang. |
| **Aksen tunggal emas `#E5A93C`** | Membedakan identitas instrumen trading (terinspirasi XAUUSD) dari palet biru-ungu generik sekaligus menandai aksi primer dan fokus keyboard. |
| **IBM Plex Sans + IBM Plex Mono (`tabular-nums`)** | Menjaga keterbacaan label kecil pada latar gelap dan memastikan angka harga serta lot tidak bergeser horizontal saat berubah real-time. |
| **Split-pane asimetris di layar Kalkulator** | Memisahkan zona input parameter di kiri dari focal point hasil ukuran lot dan guardrail risiko di kanan agar keputusan eksekusi terbaca dalam sekali lirik. |
| **Daily Drawdown Guard di puncak Analitik** | Menempatkan metrik penyelamat modal harian sebagai informasi pertama sebelum trader membuka posisi baru. |
| **Bottom nav di mobile + left rail collapsible di desktop** | Menjaga 4 layar utama tetap terjangkau satu ibu jari di ponsel sambil memaksimalkan ruang horizontal di layar desktop. |
| **Radius bertingkat (`10px` / `6px` / `4px`) tanpa glow/glass** | Membedakan hierarki panel, kontrol input, dan lencana status secara jernih tanpa kebisingan visual. |
| **Ikon `lucide-react` terbatas pada aksi fungsional** | Mempercepat pemindaian tombol aksi dan status tanpa menambahkan dekorasi generik atau emoji. |
