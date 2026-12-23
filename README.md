<div align="center">

# 🌐 BEKASI FIBER NOC
### Enterprise GIS Optical Transport Network Mapping & Automated OTDR Fault Locator System

[![Next.js](https://img.shields.io/badge/Next.js-16.3.4-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2.8-blue?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-MIT-purple?style=for-the-badge)](LICENSE)

<p align="center">
  <b>Sistem Pemetaan Jaringan Fiber Optik Terpadu & Penentuan Titik Putus Kabel Cerdas</b><br/>
  Pemerintah Kabupaten Bekasi · Dinas Komunikasi, Informatika, Persandian dan Statistik (Diskominfosantik)
</p>

[Fitur Utama](#-fitur-utama) •
[Arsitektur](#-arsitektur-sistem) •
[Tech Stack](#-teknologi--dependensi) •
[Instalasi](#-panduan-instalasi--menjalankan) •
[Akun Default](#-akun-default-setelah-build-pertama) •
[Hak Akses](#-matriks-hak-akses-rbac) •
[Basemap Tanpa API Key](#-arsitektur-peta-gis-100-gratis)

---

</div>

## 📖 Tentang Bekasi Fiber NOC

**BEKASI FIBER NOC** adalah platform *Network Operations Center (NOC)* berbasis sistem informasi geospasial (GIS) canggih yang dirancang untuk memetakan, mengelola, dan memonitor seluruh infrastruktur jaringan serat optik milik Pemerintah Kabupaten Bekasi secara *real-time*.

Platform ini menggabungkan visualisasi peta geospasial berkecepatan tinggi dengan kalkulasi algoritma **OTDR (Optical Time-Domain Reflectometer)**, memungkinkan teknisi dan tim tanggap insiden untuk menentukan titik putus fisik kabel (*fiber cut*) secara presisi dalam hitungan detik hingga sub-meter di atas peta jalan.

---

## ✨ Fitur Utama

### 1. 🗺️ Interactive GIS Optical Mapping Engine
- **Visualisasi Multilayer Geospasial**: Menampilkan rute kabel udara (*aerial pole*) dan bawah tanah (*underground duct / manhole*) dengan garis putus-putus dan ketebalan dinamis.
- **5 Basemap Gratis Berkualitas Tinggi**: Pilihan layer peta Jalan OSM, ESRI World Street, ESRI Satelit Resolusi Tinggi, CartoDB Positron (Terang), dan CartoDB Dark Matter (Gelap).
- **Auto-Upscaling Engine**: Tile upscaling otomatis hingga zoom level 19 tanpa error *"Map data not yet available"*.
- **Pencarian Cepat & Auto Fly-To**: Cari nama rute, kode kabel, ODC/ODP, Joint Closure, maupun insiden dengan transisi kamera halus.
- **Kustomisasi Warna Kabel Langsung**: Pengaturan palet warna kabel udara dan kabel bawah tanah langsung di atas peta dengan penyimpanan instan.
- **Dual Distance Metrics**: Perhitungan jarak geodetik murni (*geodesic geographic distance*) berdampingan dengan panjang fisik kabel aktual beserta *slack loop / spare*.

### 2. ⚡ Automated OTDR Fault Locator (Penentu Titik Putus)
- **Kalkulasi Titik Putus Presisi**: Masukkan jarak bacaan alat ukur OTDR (dalam meter/km), sistem otomatis memproyeksikan titik koordinat insiden di sepanjang lintasan kabel menggunakan algoritma Turf.js (`@turf/along` & `@turf/line-slice`).
- **Analisis Dampak Aset**: Otomatis mendeteksi ODC, ODP, atau Joint Closure terdekat dari titik putus kabel.
- **Estimasi Penanganan**: Menghitung sisa jarak ke ujung rute, segmen kabel yang terdampak, serta rekomendasi penempatan tim teknisi lapangan.

### 3. 🛡️ Super Admin Cockpit & Master Data Center
- **Interactive Route Plotter (Drawer Peta)**: Tambah dan ubah rute baru dengan mengeklik langsung pada peta, lengkap dengan fitur undo, reset, serta penghitungan panjang otomatis.
- **Manajemen Aset Fiber (ODC, ODP, PoP, Joint Closure, Slack Loop)**: Plot aset langsung di peta dengan fitur **Snap to Cable** otomatis (`@turf/nearest-point-on-line`).
- **Manajemen Pengguna & RBAC**: Kelola akun pengguna, reset password instan, dan kontrol status aktif.
- **Audit Trail & Immutable Edit Logs**: Riwayat lengkap setiap penambahan, pembaruan, dan penghapusan data untuk kebutuhan audit NOC.
- **Kustomisasi Identitas Portal & SEO**: Ubah nama aplikasi, logo, tagline, kontak darurat NOC, hingga metadata OpenGraph langsung melalui dashboard tanpa restart server.
- **Alur Persetujuan Hapus Rute**: User hanya bisa mengajukan penghapusan rute miliknya (status `PENDING`); rute baru benar-benar dihapus setelah disetujui Super Admin.
- **Panel Persetujuan di Super Admin**: Semua permintaan hapus tampil di panel kuning khusus di atas tabel rute, lengkap dengan tombol **Setujui** dan **Tolak**.
- **Riwayat Versi Rute (Undo)**: Setiap edit dan hapus otomatis menyimpan snapshot data lama ke tabel `route_versions`, sehingga data bisa dipulihkan lewat ikon riwayat di daftar rute, termasuk rute yang sudah terlanjur dihapus.
- **Pencarian Rute**: Filter cepat pada daftar rute berdasarkan nama, kode, atau tipe instalasi.

### 4. 👥 Multi-User Route Ownership
- **Setiap user punya rute sendiri**: User biasa dapat membuat, mengedit, dan menambah aset pada rute FO miliknya sendiri.
- **Aturan visibilitas dashboard**: User melihat rute miliknya sendiri **plus** rute buatan Super Admin (read-only, tidak bisa dihapus/diedit). Rute milik sesama user lain tidak ditampilkan.
- **Super Admin melihat semua**: Seluruh rute dari semua user tampil di peta & tabel Super Admin, dengan badge `PENDING` untuk rute yang menunggu persetujuan hapus.
- **Isolasi Kepemilikan**: Divalidasi di level API (`GET /api/routes`, `/api/assets` memfilter per user; `PATCH`/`DELETE` menolak 403 untuk rute orang lain), bukan hanya di tampilan.
- **Deep Link Peta**: Tombol **Peta FO** pada tabel rute membuka dashboard dengan rute tersebut langsung terpilih dan ter-zoom (`/dashboard?route=<id>`).
- **Kontrol Indexing Google**: Directive `robots` (`index, follow` / `noindex, follow` / `noindex, nofollow`) diatur dari menu Identitas & SEO dan langsung diterapkan ke metadata halaman.

### 5. 📱 Antarmuka Responsif Mobile & Desktop
- **Navbar Modern Terpadu**:
  - *Desktop*: Satu baris navigasi elegan dengan menu modul di tengah, badge counter data, dan kontrol tema.
  - *Mobile & Tablet*: Header ringkas dengan satu tombol **Menu** yang membuka drawer geser berisi seluruh modul (ikon, deskripsi, dan badge counter), plus akses cepat ke Peta FO dan Logout.
- **Bebas Tabrakan UI**: Tata letak diuji pada layar ponsel (iPhone & Android) sehingga kontrol zoom, kotak pencarian, legenda kabel, dan tombol menu tidak saling menutupi.
- **Dukungan Penuh Mode Terang (Light) & Gelap (Dark)**: Kontras tinggi yang nyaman di mata untuk pemantauan malam hari maupun survei lapangan siang hari.
- **Halaman Login Ringkas**: Form masuk terpusat dengan validasi, toggle tampil/sembunyi password, indikator status database, dan tautan bantuan akses ke administrator.

---

## 🏗️ Arsitektur Sistem

```mermaid
graph TD
    subgraph Client ["Frontend Layer (Next.js 16 + React 19)"]
        UI["Modern Responsive UI / Navbar"]
        Map["Leaflet GIS Viewport"]
        Switcher["Basemap Layer Switcher"]
        OTDR["OTDR Calculator Module"]
        Admin["Super Admin Master Data Cockpit"]
    end

    subgraph GeoEngine ["Geospatial & Analysis Engine"]
        TurfAlong["Turf.js Along (Fault Projection)"]
        TurfSnap["Turf.js NearestPointOnLine (Asset Snap)"]
        TurfLength["Geodesic Length & Slack Calc"]
    end

    subgraph Backend ["Server & API Layer (Next.js App Router)"]
        AuthAPI["/api/auth (JWT & RBAC Guard)"]
        RoutesAPI["/api/routes (Backbone FO CRUD)"]
        AssetsAPI["/api/assets (ODC/ODP CRUD)"]
        LogsAPI["/api/logs (Audit Trail Logger)"]
        SettingsAPI["/api/settings (System Brand & SEO)"]
    end

    subgraph Storage ["Database Layer"]
        PG[("PostgreSQL 16 Database")]
    end

    UI --> Backend
    Map --> GeoEngine
    OTDR --> TurfAlong
    Admin --> TurfSnap
    Backend --> PG
```

---

## 🧰 Teknologi & Dependensi

| Kategori | Teknologi | Deskripsi / Penggunaan |
| :--- | :--- | :--- |
| **Framework** | Next.js 16.3.4 (App Router) | Server-side rendering, API routes, dan dynamic font optimization |
| **Frontend UI** | React 19.2.8 | Komponen UI reaktif berkinerja tinggi |
| **Styling** | Tailwind CSS v4 | Styling berbasis utilitas modern dengan `@custom-variant dark` |
| **Peta GIS** | Leaflet 1.9.4 & React-Leaflet 5 | Engine visualisasi peta interaktif web |
| **Analisis Geospasial** | Turf.js 7.4.0 (`@turf/along`, `@turf/line-slice`, `@turf/nearest-point-on-line`) | Perhitungan koordinat putus kabel dan snapping aset |
| **Database** | PostgreSQL 16 (`pg`) | Penyimpanan rute kabel, aset, pengguna, dan audit log |
| **Autentikasi** | JWT (`jsonwebtoken`) & `bcryptjs` | Pengamanan sesi dan enkripsi kata sandi berbasis RBAC |
| **Ikonografi** | Lucide React | Set ikon modern dan konsisten |

---

## 📁 Struktur Direktori Proyek

```text
bekasi-fiber-noc/
├── public/                     # Aset statis & logo instansi
├── src/
│   ├── app/                    # Next.js App Router Pages & API Endpoints
│   │   ├── api/                # RESTful API Endpoints
│   │   │   ├── assets/         # CRUD Aset Fiber (ODC, ODP, Closure)
│   │   │   ├── auth/           # Login, Register, & Token Verification
│   │   │   ├── incidents/      # Manajemen insiden gangguan kabel
│   │   │   ├── init/           # Database migration & bootstrap data
│   │   │   ├── logs/           # NOC Audit Trail Logs
│   │   │   ├── routes/         # CRUD Rute Backbone, Geometri Jalur, Versi & Approval Hapus
│   │   │   ├── settings/       # Pengaturan Identitas, Logo, & SEO
│   │   │   └── users/          # Manajemen Pengguna & Hak Akses
│   │   ├── dashboard/          # Halaman Utama Peta GIS & OTDR
│   │   ├── superadmin/         # Portal Master Data & Pusat Kendali Admin
│   │   ├── globals.css         # Tailwind CSS v4 & custom design tokens
│   │   ├── layout.tsx          # Root Layout & Dynamic Metadata
│   │   └── page.tsx            # Portal Login & Gate Masuk
│   ├── components/             # Reusable UI & GIS Components
│   │   ├── admin/              # Komponen Khusus Superadmin (Map Drawer, Plotter)
│   │   ├── map/                # Switcher Basemap Multi-Layer & Fallback
│   │   ├── tabs/               # Tab Konten (Routes, Assets, Users, OTDR, Calc)
│   │   ├── MapView.tsx         # GIS Map Engine & Leaflet Container Utama
│   │   ├── Sidebar.tsx         # Panel Navigasi & Kontrol Jaringan
│   │   └── StatsBar.tsx        # Indikator Panjang Kabel & Spare
│   ├── context/
│   │   └── AppContext.tsx      # Global State Management (Tema, Rute, Aset, User)
│   └── lib/                    # Helper Utilities & Database Client
│       ├── audit.ts            # Audit logging helper
│       ├── auth.ts             # JWT signing & role verification
│       ├── db.ts               # PostgreSQL connection pool
│       ├── format.ts           # Format angka, km, meter, & tanggal
│       ├── geo.ts              # Rumus jarak geodesik & kalkulasi kabel
│       ├── init-db.ts          # Skema database PostgreSQL
│       └── types.ts            # TypeScript interface definitions
├── .env.example                # Template environment variables
├── package.json                # Project dependencies & scripts
└── README.md                   # Dokumentasi proyek
```

---

## 🚀 Panduan Instalasi & Menjalankan

### 1. Prasyarat Sistem
- **Node.js**: Versi `20.x` atau lebih baru
- **Package Manager**: `npm` (atau `pnpm` / `yarn`)
- **Database**: PostgreSQL versi `14+` atau database cloud (Supabase / Neon / Railway)

### 2. Clone Repositori
```bash
git clone https://github.com/mrshollo/fiber.git
cd fiber
```

### 3. Instalasi Dependensi
```bash
npm install
```

### 4. Konfigurasi Environment Variables
Salin file `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Sesuaikan konfigurasi koneksi database dan kunci JWT:
```env
# Database Configuration (PostgreSQL)
PG_HOST=localhost
PG_PORT=5432
PG_USER=postgres
PG_PASSWORD=password_database_anda
PG_DATABASE=bekasi_fiber_noc

# JWT Secret untuk Autentikasi Sesi
JWT_SECRET=buat_kunci_rahasia_jwt_yang_sangat_aman_disini

# Opsional: hanya untuk membuat Super Admin pertama pada database kosong.
# Isi hanya di .env lokal/private, jangan commit nilainya.
NOC_BOOTSTRAP_ADMIN_EMAIL=
NOC_BOOTSTRAP_ADMIN_PASSWORD=

# Logo Brand Publik
NEXT_PUBLIC_LOGO_URL=https://share-storage.bekasikab.go.id/public/logo-bekasikab.jpg
```
Sebelum inisialisasi database pertama, isi email admin yang Anda kendalikan dan password acak yang unik (minimal 12 karakter) pada `.env`. Password acak dapat dibuat dengan Node.js:
```bash
node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"
```
`.env` sudah diabaikan Git. Jangan pernah mengisi nilai rahasia di `.env.example` atau mengunggah `.env` ke repositori.

### 5. Inisialisasi Database
Jalankan dev server, lalu sistem otomatis memverifikasi atau Anda dapat memanggil endpoint bootstrap data awal:
```bash
# Otomatis saat server dev pertama kali dijalankan atau panggil GET http://localhost:3000/api/init
```

### 6. Menjalankan Server Pengembangan
```bash
npm run dev
```
Buka browser dan akses:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🔑 Akun Pertama dan Bootstrap Database

Aplikasi **tidak menyediakan email/password default atau akun demo**. Pada database baru, inisialisasi hanya membuat skema. Untuk membuat Super Admin pertama, isi `NOC_BOOTSTRAP_ADMIN_EMAIL` dan `NOC_BOOTSTRAP_ADMIN_PASSWORD` secara privat di `.env` sebelum menjalankan `npm run dev` atau memanggil `/api/init`.

- Gunakan alamat email yang Anda kendalikan dan password acak unik minimal 12 karakter.
- Bootstrap hanya membuat akun ketika database belum memiliki Super Admin. Inisialisasi berikutnya tidak mengganti password atau membuat ulang akun.
- Setelah login, buat akun **USER** dari menu **Kelola Users** bila dibutuhkan.
- Database lama tidak diubah atau dihapus oleh perubahan ini. Jika sebelumnya memakai kredensial bootstrap bawaan yang pernah tersimpan di repositori, segera ganti password akun yang masih aktif melalui admin panel.
- Jika kredensial lama sudah pernah di-push ke repositori publik, menghapus teks di commit terbaru saja tidak menghapusnya dari riwayat Git. Rotasi password dan rahasia terkait, lalu bersihkan riwayat repositori bila diperlukan.

---

## 🔐 Matriks Hak Akses (RBAC)

Sistem mengadopsi kontrol akses berbasis peran *(Role-Based Access Control)*:

| Fitur / Modul | Super Admin | User / Teknisi |
| :--- | :---: | :---: |
| Akses Visual Peta FO GIS | ✅ | ✅ |
| Penggunaan Kalkulator OTDR | ✅ | ✅ |
| Pencarian Aset & Rute | ✅ | ✅ |
| Kustomisasi Warna Kabel Peta | ✅ | ✅ |
| Tambah / Edit Rute FO Langsung di Peta | ✅ (semua rute) | ✅ (rute milik sendiri) |
| Tambah / Edit Aset (ODC/ODP) dengan Snap | ✅ (semua rute) | ✅ (rute milik sendiri) |
| Hapus Rute & Aset Milik Sendiri | ✅ Langsung | ⏳ Menunggu persetujuan |
| Setujui / Tolak Permintaan Hapus Rute | ✅ | ❌ |
| Manajemen Pengguna (Tambah, Edit, Hapus) | ✅ | ❌ |
| Reset Password Pengguna | ✅ | ❌ |
| Lihat Audit Trail & Log Pengeditan | ✅ | ❌ |
| Kustomisasi Branding & Metadata SEO | ✅ | ❌ |

---

## 🗺️ Arsitektur Peta GIS 100% Gratis

Aplikasi ini dibangun dengan komitmen **zero-cost mapping**, tanpa ketergantungan pada Google Maps API atau Mapbox token berbayar:

1. **OpenStreetMap (OSM Standard)**: Tile gratis komunitas global.
2. **ESRI World Street Map**: Peta jalan detail dengan konfigurasi `maxNativeZoom: 16` dan client-side upscale otomatis hingga level 19 untuk mencegah error tile tidak ditemukan.
3. **ESRI World Imagery (Satelit)**: Citra satelit resolusi tinggi asli hingga level 19 untuk memantau jalur kabel fisik dan kondisi vegetasi tiang.
4. **CartoDB Positron & Dark Matter**: Peta monokrom vektor raster berkinerja tinggi untuk keterbacaan optimal pada siang maupun malam hari.

---

## 🛡️ Keamanan & Kepatuhan Data

- Kata sandi dienkripsi menggunakan algoritma *salted hashing* **bcrypt**.
- Setiap aksi modifikasi data (Create, Update, Delete) dicatat secara otomatis ke dalam tabel `edit_logs` lengkap dengan ID aktor, stempel waktu, dan detail perubahan.
- Sanitasi input dan penggunaan *parameterized queries* pada PostgreSQL untuk mencegah serangan SQL Injection.

---

<div align="center">

Dibuat dengan dedikasi untuk **Pemerintah Kabupaten Bekasi**  
*Mewujudkan Infrastruktur Digital yang Handal, Tangguh, dan Terintegrasi Menuju Bekasi Smart Governance.*

</div>
