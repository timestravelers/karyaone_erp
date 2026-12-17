import { escapeHtml, SVG_ICONS, hasModuleAccess } from '../utils.js';

export const ODOO_APPS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    iconKey: 'dashboard',
    color: '#0b4f8a',
    summary: 'Ringkasan eksekutif real-time untuk memantau KPI penjualan, pembelian, stok gudang, proyek aktif, dan arus kas.',
    howTo: 'Buka Dashboard untuk melihat grafik performa, daftar aktivitas tertunda, serta peringatan stok minimum secara langsung.',
    features: ['KPI Real-Time', 'Ringkasan Stok & Proyek', 'Aktivitas & Notifikasi']
  },
  {
    id: 'master-data',
    label: 'Material & Master',
    iconKey: 'products',
    color: '#4f46e5',
    entity: 'products',
    summary: 'Pusat pengelolaan seluruh data induk perusahaan: Material, Customer, Vendor, Proyek, Gudang, Tools, Consumables, Kendaraan, Driver, Akun COA, Pajak, dan Satuan/UOM.',
    howTo: 'Pilih tab kategori di bagian atas, klik + Create untuk menambah data baru, atau double-click baris untuk edit cepat secara inline.',
    features: ['Material & Jasa', 'Customer & Vendor', 'Gudang, Proyek & Site', 'Tools, Armada & COA']
  },
  {
    id: 'crm-sales',
    label: 'CRM & Sales',
    iconKey: 'crm',
    color: '#d95b76',
    summary: 'Mengelola prospek penjualan (Lead & Opportunity), penawaran harga (Quotation), Sales Order, hingga retur penjualan.',
    howTo: 'Buat Lead baru → Konversi menjadi Opportunity/Customer → Terbitkan Quotation → Konversi menjadi Sales Order.',
    features: ['Pipeline CRM Kanban', 'Quotation & Revisi', 'Sales Order', 'Sales Return / Credit Note']
  },
  {
    id: 'procurement',
    label: 'Purchase',
    iconKey: 'procurement',
    color: '#18a689',
    summary: 'Mengelola alur pengadaan barang, tools, dan consumables dari permintaan internal (PR), RFQ, PO (dengan riwayat harga vendor otomatis), penerimaan gudang (GRN), hingga retur pembelian.',
    howTo: 'Buat PR → Bandingkan penawaran di RFQ → Terbitkan PO (atau tarik dari PR, harga terakhir vendor otomatis terisi) → Approve → Terima (GRN) atau buat Purchase Return multi-item.',
    features: ['PR & Tarik Data ke PO', 'RFQ & Penawaran Modal', 'Vendor Pricelist Otomatis', 'GRN & Purchase Return']
  },
  {
    id: 'operations',
    label: 'Inventory & Tools',
    iconKey: 'operations',
    color: '#d97706',
    summary: 'Memantau seluruh stok barang, tools, dan consumables di Gudang maupun di Site (dengan kolom Location), peminjaman alat, posisi & riwayat alat, Stock Opname, Scrap/Afkir, serta Workshop Work Order.',
    howTo: 'Cek posisi barang di Gudang/Site lalu klik Create Surat Jalan atau Create Pengembalian. Di tab Tools & Workshop, double-click baris Stock Opname untuk input cepat & cetak hasil opname.',
    features: ['Stok Gudang & Site (Location)', 'Create Surat Jalan & Retur', 'Posisi, Riwayat & Pinjam Alat', 'Stock Opname, Scrap & Workshop']
  },
  {
    id: 'logistics',
    label: 'Surat Jalan & Fleet',
    iconKey: 'logistics',
    color: '#0284c7',
    summary: 'Mengatur pengiriman barang/tools ke site proyek atau customer menggunakan armada dan driver perusahaan, lengkap dengan tanggungan proyek & Berita Acara.',
    howTo: 'Buat Surat Jalan pengiriman → Lacak status (Draft → Ready → Done → Approved) → Proses Pengembalian Site saat proyek selesai.',
    features: ['Surat Jalan Pengiriman', 'Tanggungan Proyek', 'Berita Acara & Retur', 'Log Armada & BBM']
  },
  {
    id: 'projects',
    label: 'Projects',
    iconKey: 'projects',
    color: '#8b7e2f',
    summary: 'Khusus Project Manager untuk mengelola pipeline proyek dalam tampilan Kanban Drag & Drop (Draft, Running, Completed), milestone & WBS, biaya proyek, serta perbandingan budget vs aktual.',
    howTo: 'Klik + Proyek Baru atau seret kartu proyek antar kolom Draft → Running → Completed. Klik kartu proyek untuk mengisi Milestones & WBS serta Project Expenses di bawahnya.',
    features: ['Kanban Drag & Drop Status', '+ Proyek Baru & Pencarian', 'Milestones & WBS', 'Budget vs Realisasi Biaya']
  },
  {
    id: 'finance',
    label: 'Accounting',
    iconKey: 'finance',
    color: '#c86428',
    summary: 'Sistem akuntansi double-entry terintegrasi: Tagihan AR/AP, Pembayaran, Jurnal Umum, Rekonsiliasi Bank Otomatis, Aset Tetap & Depresiasi, serta Laporan Keuangan.',
    howTo: 'Terbitkan Invoice/Vendor Bill (atau buat langsung dari PO) → Catat Payment → Cocokkan mutasi di Bank Reconciliation & hitung depresiasi aset.',
    features: ['Invoices AR/AP & Payment', 'General Journal & Neraca', 'Bank Reconciliation Auto', 'Fixed Assets & Depresiasi']
  },
  {
    id: 'reports',
    label: 'Reports & Builder',
    iconKey: 'reports',
    color: '#7c3aed',
    summary: 'Pusat laporan operasional terpadu, KaryaOne Report Studio (WYSIWYG & Code Editor), Form Builder dinamis, serta backup database.',
    howTo: 'Pilih laporan bawaan untuk ekspor CSV/PDF, atau buka KaryaOne Report Studio untuk mendesain template cetakan dengan drag-and-drop logo & field.',
    features: ['KaryaOne Report Studio', 'WYSIWYG & Code Editor', 'Dynamic Form Builder', 'Backup & Restore']
  },
  {
    id: 'contacts',
    label: 'Contacts',
    iconKey: 'contacts',
    color: '#0f766e',
    route: 'master-data',
    entity: 'contacts',
    summary: 'Buku alamat terpusat untuk seluruh kontak PIC Customer, Vendor, Supplier, dan rekanan proyek.',
    howTo: 'Tambah atau cari kontak PIC lengkap dengan jabatan, telepon, dan email untuk dihubungkan ke transaksi penjualan maupun pengadaan.',
    features: ['Kontak PIC Customer', 'Kontak Vendor & Supplier', 'Riwayat & Pencarian Cepat']
  },
  {
    id: 'administration',
    label: 'Users & RBAC',
    iconKey: 'administration',
    color: '#475569',
    summary: 'Mengelola akun pengguna sistem, pembagian peran (18 Role RBAC), serta pengaturan hak akses per modul (View, Create, Edit, Approve).',
    howTo: 'Buat user baru, tetapkan role sesuai departemen, atau atur matriks izin akses role secara granular.',
    features: ['Manajemen User', '18 Role RBAC', 'Matriks Hak Akses']
  },
  {
    id: 'settings',
    label: 'Settings',
    iconKey: 'settings',
    color: '#00a09d',
    summary: 'Konfigurasi identitas perusahaan, upload logo resmi untuk laporan, tema warna & background, serta format penomoran dokumen otomatis.',
    howTo: 'Lengkapi Profil Perusahaan dan upload Logo di tab Logo & Laporan agar otomatis tampil pada cetakan PDF dan Report Studio.',
    features: ['Profil & NPWP Perusahaan', 'Upload Logo Resmi', 'Tema & Tampilan', 'Penomoran Dokumen']
  }
];

export function renderHomeLauncher(container, { user, erpConfig, onLaunchApp }) {
  let query = '';
  let selectedId = ODOO_APPS[0].id;
  const initial = escapeHtml((user?.fullName || user?.username || 'U').charAt(0).toUpperCase());

  const enabledMods = (erpConfig && erpConfig.modules) || null;
  const visibleApps = ODOO_APPS.filter((a) => {
    const modOn = !enabledMods || enabledMods[a.id] !== false;
    return modOn && hasModuleAccess(user, a.id);
  });

  function render() {
    const list = query.trim()
      ? visibleApps.filter((a) =>
          a.label.toLowerCase().includes(query.trim().toLowerCase()) ||
          (a.summary || '').toLowerCase().includes(query.trim().toLowerCase())
        )
      : visibleApps;

    const selectedApp = list.find((a) => a.id === selectedId) || list[0] || ODOO_APPS[0];
    if (selectedApp) selectedId = selectedApp.id;

    container.innerHTML = `
      <div class="odoo-home" style="max-width:1180px;margin:0 auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;width:100%;margin-bottom:14px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="./assets/karyaone-logo.jpg" alt="KaryaOne ERP" style="width:46px;height:46px;border-radius:12px;object-fit:cover;border:1px solid var(--border-color);" />
            <div style="text-align:left;">
              <h2 style="margin:0;font-size:20px;font-weight:700;">Selamat Datang, ${escapeHtml(user.fullName)}</h2>
              <div style="font-size:12.5px;color:var(--text-secondary);">KaryaOne ERP • Klik 1x untuk lihat info modul • <strong>Double-click</strong> ikon untuk membuka</div>
            </div>
          </div>
          <div class="odoo-home-search" style="margin:0;width:min(320px,100%);">
            <input type="text" id="odoo-app-search" placeholder="Cari modul atau fitur..." value="${escapeHtml(query)}" />
          </div>
        </div>

        <div style="display:grid;grid-template-columns:minmax(320px,1.2fr) minmax(300px,0.85fr);gap:20px;width:100%;align-items:start;">
          <div class="card" style="padding:18px;">
            <div class="odoo-app-grid" style="margin:0;justify-items:center;">
              ${list.map((app) => {
                const isSel = selectedApp && app.id === selectedApp.id;
                return `
                  <div class="odoo-app-tile ${isSel ? 'selected' : ''}" data-app="${escapeHtml(app.id)}" title="Klik 1x: Info • Double-click: Buka ${escapeHtml(app.label)}" style="padding:10px 6px;border-radius:12px;border:2px solid ${isSel ? 'var(--accent)' : 'transparent'};background:${isSel ? 'var(--bg-muted)' : 'transparent'};transition:all .15s;">
                    <div class="odoo-tile-icon" style="background:${app.color};">
                      <span style="width:32px;height:32px;display:inline-flex;">${SVG_ICONS[app.iconKey] || ''}</span>
                    </div>
                    <div class="odoo-tile-label">${escapeHtml(app.label)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="card" id="home-info-panel" style="padding:20px;text-align:left;position:sticky;top:72px;">
            ${selectedApp ? `
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid var(--border-color);">
                <div class="odoo-tile-icon" style="background:${selectedApp.color};width:48px;height:48px;flex-shrink:0;">
                  <span style="width:26px;height:26px;display:inline-flex;">${SVG_ICONS[selectedApp.iconKey] || ''}</span>
                </div>
                <div>
                  <h3 style="margin:0;font-size:17px;">${escapeHtml(selectedApp.label)}</h3>
                  <span style="font-size:11.5px;color:var(--text-muted);">Informasi &amp; Panduan Singkat Modul</span>
                </div>
              </div>
              <div style="margin-bottom:12px;">
                <div style="font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;margin-bottom:4px;">Apa Fungsinya?</div>
                <p style="margin:0;font-size:13px;line-height:1.55;color:var(--text-primary);">${escapeHtml(selectedApp.summary)}</p>
              </div>
              <div style="margin-bottom:14px;">
                <div style="font-size:12px;font-weight:700;color:var(--accent);text-transform:uppercase;margin-bottom:4px;">Bagaimana Cara Pakainya?</div>
                <p style="margin:0;font-size:13px;line-height:1.55;color:var(--text-secondary);">${escapeHtml(selectedApp.howTo)}</p>
              </div>
              <div style="margin-bottom:16px;">
                <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">Menu &amp; Fitur Utama:</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${(selectedApp.features || []).map((ft) => `<span class="badge badge-info" style="font-size:11.5px;">${escapeHtml(ft)}</span>`).join('')}
                </div>
              </div>
              <button type="button" class="btn btn-primary" id="btn-launch-selected" style="width:100%;justify-content:center;padding:10px 14px;">
                Buka Modul ${escapeHtml(selectedApp.label)} &rarr;
              </button>
            ` : '<p style="color:var(--text-muted);">Pilih salah satu ikon modul di sebelah kiri.</p>'}
          </div>
        </div>
      </div>
    `;

    const inp = container.querySelector('#odoo-app-search');
    inp.oninput = (e) => {
      query = e.target.value;
      render();
      const n = container.querySelector('#odoo-app-search');
      n.focus();
      n.setSelectionRange(n.value.length, n.value.length);
    };

    container.querySelectorAll('.odoo-app-tile').forEach((tile) => {
      tile.onclick = () => {
        selectedId = tile.dataset.app;
        render();
      };
      tile.ondblclick = () => {
        const app = ODOO_APPS.find((a) => a.id === tile.dataset.app);
        if (app) onLaunchApp(app);
      };
    });

    const launchBtn = container.querySelector('#btn-launch-selected');
    if (launchBtn && selectedApp) {
      launchBtn.onclick = () => onLaunchApp(selectedApp);
    }
  }

  render();
}
