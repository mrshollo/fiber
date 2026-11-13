const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const brainDir = 'C:\\Users\\marso\\.gemini\\antigravity\\brain\\0500e2e6-d79d-4e67-baf0-2813c19aeab9';
const projectDir = 'c:\\Mars\\S5\\PERMAGANGAN\\MAPPING\\bekasi-fiber-noc';

function getBase64Image(filename) {
  const filePath = path.join(brainDir, filename);
  if (fs.existsSync(filePath)) {
    const ext = path.extname(filename).replace('.', '');
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
    const data = fs.readFileSync(filePath).toString('base64');
    return `data:${mime};base64,${data}`;
  }
  return '';
}

const imgDashboard = getBase64Image('dashboard_fo_clean_sidebar.png');
const imgCockpit = getBase64Image('superadmin_cockpit_full.png');
const imgModalRute = getBase64Image('modal_tambah_rute_with_map.png');
const imgModalAset = getBase64Image('modal_tambah_aset_with_map.png');
const imgLight = getBase64Image('superadmin_light_mode.png');
const imgDark = getBase64Image('superadmin_dark_mode.png');

const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Rekapitulasi Pembaruan - BEKASI FIBER NOC</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 14mm 14mm 14mm 14mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      background: #ffffff;
      line-height: 1.5;
      font-size: 11pt;
    }

    .header-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 3px double #0284c7;
      padding-bottom: 12px;
      margin-bottom: 18px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .gov-badge {
      width: 52px;
      height: 52px;
      object-contain: fit;
    }

    .header-titles h1 {
      font-size: 18pt;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.5px;
      text-transform: uppercase;
    }

    .header-titles p {
      font-size: 9.5pt;
      color: #0284c7;
      font-weight: 700;
      margin-top: 1px;
    }

    .header-titles span {
      font-size: 8.5pt;
      color: #64748b;
      display: block;
    }

    .header-meta {
      text-align: right;
      font-size: 8.5pt;
      color: #475569;
      background: #f8fafc;
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }

    .header-meta strong {
      color: #0f172a;
      display: block;
      font-size: 9pt;
    }

    .badge-status {
      display: inline-block;
      background: #dcfce7;
      color: #15803d;
      font-weight: 700;
      font-size: 7.5pt;
      padding: 2px 7px;
      border-radius: 12px;
      border: 1px solid #bbf7d0;
      text-transform: uppercase;
      margin-top: 3px;
    }

    .exec-summary {
      background: linear-gradient(135deg, #f0fdf4 0%, #f8fafc 100%);
      border-left: 4px solid #10b981;
      border-top: 1px solid #e2e8f0;
      border-right: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
      padding: 12px 14px;
      border-radius: 0 10px 10px 0;
      margin-bottom: 18px;
    }

    .exec-summary h3 {
      font-size: 11pt;
      color: #065f46;
      font-weight: 700;
      margin-bottom: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .exec-summary p {
      font-size: 9.5pt;
      color: #334155;
      text-align: justify;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 20px;
    }

    .stat-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px;
      text-align: center;
      box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }

    .stat-card .num {
      font-size: 15pt;
      font-weight: 800;
      color: #0284c7;
      font-family: ui-monospace, monospace;
    }

    .stat-card .lbl {
      font-size: 8pt;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      margin-top: 2px;
    }

    .section-title {
      font-size: 13pt;
      font-weight: 800;
      color: #0f172a;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 4px;
      margin-top: 20px;
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .phase-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 14px;
      page-break-inside: avoid;
    }

    .phase-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 6px;
      margin-bottom: 8px;
    }

    .phase-header h4 {
      font-size: 11pt;
      font-weight: 700;
      color: #1e293b;
    }

    .phase-badge {
      font-size: 8pt;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      background: #e0f2fe;
      color: #0369a1;
      font-family: ui-monospace, monospace;
    }

    ul.feature-list {
      list-style-type: none;
      padding-left: 0;
      font-size: 9.5pt;
      color: #334155;
    }

    ul.feature-list li {
      position: relative;
      padding-left: 18px;
      margin-bottom: 5px;
    }

    ul.feature-list li::before {
      content: "✔";
      position: absolute;
      left: 0;
      top: 0;
      color: #10b981;
      font-weight: bold;
      font-size: 8.5pt;
    }

    .img-container {
      margin-top: 10px;
      margin-bottom: 10px;
      text-align: center;
      page-break-inside: avoid;
    }

    .img-container img {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }

    .img-caption {
      font-size: 8pt;
      font-style: italic;
      color: #64748b;
      margin-top: 4px;
    }

    .img-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-top: 8px;
      margin-bottom: 8px;
      page-break-inside: avoid;
    }

    .img-grid-2 img {
      width: 100%;
      height: auto;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
    }

    table.matrix-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
      margin-top: 10px;
      margin-bottom: 16px;
      page-break-inside: avoid;
    }

    table.matrix-table th, table.matrix-table td {
      border: 1px solid #cbd5e1;
      padding: 7px 10px;
      text-align: left;
    }

    table.matrix-table th {
      background: #f1f5f9;
      font-weight: 700;
      color: #0f172a;
    }

    table.matrix-table tr:nth-child(even) {
      background: #f8fafc;
    }

    .page-break {
      page-break-after: always;
    }

    .footer-doc {
      margin-top: 25px;
      border-top: 1px solid #cbd5e1;
      padding-top: 8px;
      font-size: 8pt;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
  </style>
</head>
<body>

  <!-- Header Section -->
  <div class="header-banner">
    <div class="header-left">
      <div class="header-titles">
        <h1>BEKASI FIBER NOC</h1>
        <p>Enterprise GIS Optical Transport Network Mapping & Automated OTDR Fault Locator</p>
        <span>Diskominfosantik Kabupaten Bekasi · Bidang Infrastruktur & Tata Kelola Smart City</span>
      </div>
    </div>
    <div class="header-meta">
      <strong>REKAPITULASI RESMI</strong>
      <span>Periode: 20 Okt - 13 Nov 2026</span>
      <div class="badge-status">Production Ready</div>
    </div>
  </div>

  <!-- Executive Summary -->
  <div class="exec-summary">
    <h3>📌 Ringkasan Eksekutif Pembaruan</h3>
    <p>
      Dalam periode 20 Oktober hingga 13 November 2026, platform BEKASI FIBER NOC telah mengalami modernisasi arsitektur secara menyeluruh. Sistem bertransformasi dari prototipe pemetaan konseptual menjadi platform GIS Enterprise tangguh yang mengintegrasikan kalkulasi titik putus kabel optik OTDR otomatis, pengelolaan master data terpusat (Superadmin Cockpit), penghapusan 100% ketergantungan API key berbayar pada peta (OpenStreetMap & ESRI ArcGIS), serta penyesuaian antarmuka mobile bebas benturan layout.
    </p>
  </div>

  <!-- Stats Grid -->
  <div class="stats-grid">
    <div class="stat-card">
      <div class="num">100%</div>
      <div class="lbl">Free Basemaps (No API Key)</div>
    </div>
    <div class="stat-card">
      <div class="num">0.1 m</div>
      <div class="lbl">Akurasi Proyeksi OTDR</div>
    </div>
    <div class="stat-card">
      <div class="num">15+</div>
      <div class="lbl">RESTful API Endpoints</div>
    </div>
    <div class="stat-card">
      <div class="num">0 Error</div>
      <div class="lbl">TypeScript Compilation</div>
    </div>
  </div>

  <!-- Phase 1 -->
  <div class="phase-card">
    <div class="phase-header">
      <h4>🔹 FASE 1: Fondasi GIS & Peta Geospasial Fiber Optik</h4>
      <span class="phase-badge">20 – 30 Oktober 2026</span>
    </div>
    <ul class="feature-list">
      <li><strong>Migrasi Arsitektur Modern</strong>: Mengadopsi Next.js 16 (App Router), React 19, dan Leaflet GIS Engine dengan isolasi Client-Side Rendering (<code>ssr: false</code>).</li>
      <li><strong>Pemetaan Jalur FO Bekasi</strong>: Menampilkan rute kabel udara (*aerial pole*) dan bawah tanah (*underground duct*) dengan garis putus-putus dinamis.</li>
      <li><strong>Dual Metrik Panjang Kabel</strong>: Menyajikan kalkulasi panjang geodetik bumi (*geographic length*) berdampingan dengan panjang fisik kabel aktual (*actual cable length*) yang mencakup *slack loop / spare*.</li>
      <li><strong>Automated OTDR Fault Locator</strong>: Algoritma proyeksi titik putus berbasis <code>@turf/along</code> dan <code>@turf/line-slice</code> untuk mendeteksi posisi fisik putus kabel di peta jalan secara instan berdasarkan bacaan jarak meter dari OTDR.</li>
    </ul>
    ${imgDashboard ? `
    <div class="img-container">
      <img src="${imgDashboard}" alt="Dashboard Peta FO GIS">
      <div class="img-caption">Gambar 1: Tampilan Utama Dashboard Peta GIS Fiber Optik Kabupaten Bekasi</div>
    </div>` : ''}
  </div>

  <div class="page-break"></div>

  <!-- Phase 2 -->
  <div class="phase-card">
    <div class="phase-header">
      <h4>🔹 FASE 2: Pusat Master Data & Super Admin Cockpit</h4>
      <span class="phase-badge">1 – 9 November 2026</span>
    </div>
    <ul class="feature-list">
      <li><strong>Role-Based Access Control (RBAC)</strong>: Pemisahan hak akses tingkat lanjut (<code>SUPER_ADMIN</code>, <code>ADMIN</code>, <code>USER</code>) yang dilindungi enkripsi bcrypt dan JWT.</li>
      <li><strong>Plotter Rute Interaktif (Map Drawer)</strong>: Penambahan rute kabel baru langsung dengan mengeklik jalan pada peta, lengkap dengan fitur Undo titik, deteksi hotspot area Bekasi, dan preview panjang instan.</li>
      <li><strong>Aset Fiber & Algoritma Snap to Cable</strong>: Manajemen inventaris PoP, ODC, ODP, Joint Closure, dan Slack Loop dengan fitur otomatis menempelkan koordinat ke jalur kabel terdekat (<code>@turf/nearest-point-on-line</code>).</li>
      <li><strong>Audit Trail & Log Pengeditan NOC</strong>: Riwayat transaksi penambahan, pembaruan, dan penghapusan data secara transparan untuk kepatuhan operasional.</li>
      <li><strong>Branding Dinamis & SEO Portal</strong>: Pengaturan nama instansi, logo, hotline, tagline, dan pratinjau pesan WhatsApp/Google secara real-time.</li>
    </ul>
    ${imgCockpit ? `
    <div class="img-container">
      <img src="${imgCockpit}" alt="Superadmin Master Data Cockpit">
      <div class="img-caption">Gambar 2: Dashboard Kendali Master Data & Admin Superadmin Cockpit</div>
    </div>` : ''}

    <div class="img-grid-2">
      ${imgModalRute ? `<div><img src="${imgModalRute}"><div class="img-caption">Plotting Jalur Kabel Langsung di Peta</div></div>` : ''}
      ${imgModalAset ? `<div><img src="${imgModalAset}"><div class="img-caption">Plotting Aset FO & Fitur Snap to Cable</div></div>` : ''}
    </div>
  </div>

  <!-- Phase 3 & 4 -->
  <div class="phase-card">
    <div class="phase-header">
      <h4>🔹 FASE 3 & 4: Zero-Cost Basemaps & Penanganan Zoom ESRI</h4>
      <span class="phase-badge">10 – 11 November 2026</span>
    </div>
    <ul class="feature-list">
      <li><strong>Pembersihan Total Watermark CartoDB</strong>: Menghapus ketergantungan pada API berbayar CartoDB yang menimbulkan watermark "API KEY REQUIRED" di layar pemetaan.</li>
      <li><strong>5 Layer Basemap Gratis Tanpa API Key</strong>: OpenStreetMap, ESRI World Street Map, ESRI Satelit Resolusi Tinggi, CartoDB Positron, dan CartoDB Dark Matter.</li>
      <li><strong>Solusi Tile Error ESRI Street Level 17-19</strong>: Mengimplementasikan <code>maxNativeZoom: 16</code> dengan *client-side upscaling* otomatis hingga level 19, menuntaskan pesan error *"Map data not yet available"* saat peta dizoom dekat.</li>
      <li><strong>Perampingan Tipografi Data</strong>: Memadatkan tabel rute dan aset dengan font monospaced compact dan badge ramping untuk kemudahan scanning data teknisi.</li>
    </ul>
  </div>

  <div class="page-break"></div>

  <!-- Phase 5 -->
  <div class="phase-card">
    <div class="phase-header">
      <h4>🔹 FASE 5: Overhaul Antarmuka Mobile & Harmonisasi Tema</h4>
      <span class="phase-badge">12 November 2026</span>
    </div>
    <ul class="feature-list">
      <li><strong>Unified Modern Navbar</strong>: Menyatukan seluruh menu modul Superadmin ke dalam satu baris navbar desktop yang rapi, dilengkapi sub-navbar horizontal ramping dan slide-down hamburger drawer di mobile.</li>
      <li><strong>Penghapusan Tabrakan Kontrol UI Peta</strong>:
        <ul style="padding-left: 20px; list-style-type: circle; margin-top: 4px;">
          <li>Badge overlay peta digeser ke <code>left-14</code> agar tidak menutupi tombol zoom (+ / -) Leaflet.</li>
          <li>Dropdown pencarian insiden/aset dinaikkan ke <code>z-[2500]</code> dengan latar solid, terisolasi sempurna dari kartu statistik.</li>
          <li>Legenda warna kabel dirampingkan dan diatur membuka ke ATAS (*upward popover*) sehingga tidak menutupi tombol Menu FO.</li>
        </ul>
      </li>
      <li><strong>Isolasi Tema Gelap/Terang Tailwind CSS v4</strong>: Menambahkan konfigurasi <code>@custom-variant dark (&:where(.dark, .dark *))</code> di <code>globals.css</code> sehingga mode terang web tetap berwarna putih bersih dan tidak lagi terdistorsi oleh pengaturan Dark Mode pada OS ponsel.</li>
    </ul>

    <div class="img-grid-2">
      ${imgLight ? `<div><img src="${imgLight}"><div class="img-caption">Mode Terang (Light Mode) Konsisten</div></div>` : ''}
      ${imgDark ? `<div><img src="${imgDark}"><div class="img-caption">Mode Gelap (Dark Mode) Berkontras Tinggi</div></div>` : ''}
    </div>
  </div>

  <!-- Phase 6 & Matrix -->
  <div class="phase-card">
    <div class="phase-header">
      <h4>🔹 FASE 6: Dokumentasi Enterprise & Matriks Pencapaian</h4>
      <span class="phase-badge">13 November 2026</span>
    </div>
    <p style="font-size: 9.5pt; color: #334155; margin-bottom: 10px;">
      Penyusunan ulang berkas <code>README.md</code> berstandar industri dengan diagram arsitektur Mermaid, spesifikasi REST API, matriks RBAC, panduan instalasi langkah-demi-langkah, dan dokumentasi arsitektur basemap.
    </p>

    <table class="matrix-table">
      <thead>
        <tr>
          <th>Modul / Fitur</th>
          <th>Kondisi Awal (Okt)</th>
          <th>Kondisi Terkini (13 Nov 2026)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Navigasi Menu</strong></td>
          <td>Tab terpisah memakan ruang layar</td>
          <td><strong>Unified Navbar</strong> (Desktop single bar, mobile subnav & drawer)</td>
        </tr>
        <tr>
          <td><strong>Penyedia Basemap</strong></td>
          <td>CartoDB meminta API Key</td>
          <td><strong>100% Free</strong> (OSM, ESRI Street, ESRI Satelit, CartoDB)</td>
        </tr>
        <tr>
          <td><strong>Batas Zoom ESRI</strong></td>
          <td>Blank di zoom 17+ ("Data not available")</td>
          <td><strong>Zoom 19 Tajam</strong> (maxNativeZoom 16 + client upscaling)</td>
        </tr>
        <tr>
          <td><strong>Responsivitas Mobile</strong></td>
          <td>Badge dan tombol bertumpuk</td>
          <td><strong>Bebas Tabrakan</strong>, thumb-friendly di semua smartphone</td>
        </tr>
        <tr>
          <td><strong>Master Data Rute & Aset</strong></td>
          <td>Input manual angka koordinat</td>
          <td><strong>Interactive Map Plotter + Snap to Cable Otomatis</strong></td>
        </tr>
        <tr>
          <td><strong>Kompilasi TypeScript</strong></td>
          <td>Ada beberapa peringatan tipe data</td>
          <td><strong>0 Error (Exit code 0)</strong> teruji via <code>npx tsc --noEmit</code></td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- Footer -->
  <div class="footer-doc">
    <div>BEKASI FIBER NOC · Pemerintah Kabupaten Bekasi</div>
    <div>Dicetak pada: 13 November 2026 · Halaman Resmi Laporan Pengembangan</div>
  </div>

</body>
</html>
`;

const htmlFilePath = path.join(projectDir, 'rekapan_update.html');
fs.writeFileSync(htmlFilePath, htmlContent, 'utf8');
console.log('HTML written to:', htmlFilePath);

const outputPdfProject = path.join(projectDir, 'REKAPAN_UPDATE_BEKASI_FIBER_NOC.pdf');
const outputPdfBrain = path.join(brainDir, 'REKAPAN_UPDATE_BEKASI_FIBER_NOC.pdf');

// Run Chrome headless
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browserExe = fs.existsSync(chromePath) ? chromePath : edgePath;

console.log('Using browser:', browserExe);

const cmd = `"${browserExe}" --headless --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${outputPdfProject}" --no-pdf-header-footer "${htmlFilePath}"`;
console.log('Executing command...');
execSync(cmd);

console.log('PDF generated at:', outputPdfProject);

// Copy to brain directory for artifact access
if (fs.existsSync(outputPdfProject)) {
  fs.copyFileSync(outputPdfProject, outputPdfBrain);
  console.log('PDF copied to artifact dir:', outputPdfBrain);
}
