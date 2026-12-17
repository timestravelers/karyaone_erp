import { escapeHtml, iconHtml } from './utils.js';

export const DEV_INFO = Object.freeze({
  name: 'Muhamad Thorik',
  phone: '087888879016',
  brand: 'KaryaONE ERP',
  product: 'KaryaONE ERP — Business Operations Suite',
  role: 'Enterprise Systems Architect & Developer'
});

let locked = false;
let observerStarted = false;

export function renderDevFooterHtml() {
  return `
    <footer id="erp-dev-footer" class="erp-dev-footer" data-brand="${escapeHtml(DEV_INFO.brand)}" data-dev="${escapeHtml(DEV_INFO.name)}">
      <div class="erp-dev-meta">
        <span>&copy; 2026 <strong>${escapeHtml(DEV_INFO.brand)}</strong></span>
        <span class="erp-dev-sep">&bull;</span>
        <span>Business Operations Suite</span>
      </div>
      <div class="erp-dev-actions">
        <button type="button" id="btn-tentang-pengembang" class="btn btn-sm btn-primary">
          ${iconHtml('info', 13)}
          <span>Tentang &amp; Bantuan</span>
        </button>
      </div>
    </footer>
  `;
}

export function openAboutDeveloperModal() {
  const existing = document.getElementById('about-developer-modal');
  if (existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.id = 'about-developer-modal';
  overlay.className = 'modal-overlay';
  overlay.style.zIndex = '10080';
  overlay.innerHTML = `
    <div class="modal-card" style="width:min(460px,94vw);">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:14px;">Tentang &amp; Bantuan</strong>
        <button type="button" class="btn btn-sm dev-close">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      <div style="padding:18px 20px;display:flex;flex-direction:column;gap:12px;line-height:1.6;">
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="./assets/karyaone-logo.jpg" alt="KaryaONE ERP" style="width:48px;height:48px;border-radius:10px;object-fit:cover;border:1px solid var(--border-color);" />
          <div>
            <div style="font-size:15px;font-weight:700;">${escapeHtml(DEV_INFO.name)}</div>
            <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(DEV_INFO.role)}</div>
          </div>
        </div>
        <p style="margin:0;font-size:13px;color:var(--text-primary);">
          <strong>${escapeHtml(DEV_INFO.product)}</strong> dirancang dan dikembangkan secara khusus untuk menyatukan alur operasional perusahaan—mulai dari CRM, pengadaan, manajemen gudang, workshop &amp; alat, logistik proyek, hingga akuntansi <em>double-entry</em> dan perpajakan berbasis PostgreSQL.
        </p>
        <div style="padding:10px 12px;border-radius:8px;background:var(--bg-surface-2);border:1px solid var(--border-color);font-size:12.5px;">
          <div><strong>Kontak &amp; Dukungan Teknis:</strong></div>
          <div>WhatsApp / Telepon: <strong>${escapeHtml(DEV_INFO.phone)}</strong></div>
          <div style="color:var(--text-secondary);margin-top:4px;font-size:12px;">Tersedia untuk implementasi perusahaan, kustomisasi modul, integrasi laporan, dan pendampingan operasional.</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('.dev-close').onclick = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}

function lockApplication(reason) {
  if (locked) return;
  locked = true;
  document.body.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0f172a;color:#f8fafc;padding:24px;font-family:Inter,sans-serif;">
      <div style="max-width:520px;background:#1e293b;border:2px solid #dc2626;border-radius:12px;padding:24px;text-align:center;">
        <h2 style="margin:0 0 10px;color:#fca5a5;">Aplikasi Terkunci (Proteksi Integritas)</h2>
        <p style="margin:0 0 12px;font-size:13.5px;color:#e2e8f0;line-height:1.6;">${escapeHtml(reason)}</p>
        <p style="margin:0;font-size:12px;color:#94a3b8;">Pengembang Resmi: ${escapeHtml(DEV_INFO.name)} (${escapeHtml(DEV_INFO.phone)})</p>
      </div>
    </div>
  `;
}

export function verifyFooterIntegrity() {
  if (locked) return false;
  const footer = document.getElementById('erp-dev-footer');
  const btn = document.getElementById('btn-tentang-pengembang');
  if (!footer || !btn) {
    lockApplication('Footer brand atau tombol Tentang & Bantuan dihapus atau tidak ditemukan.');
    return false;
  }
  const style = window.getComputedStyle(footer);
  const btnStyle = window.getComputedStyle(btn);
  if (
    style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0 ||
    btnStyle.display === 'none' || btnStyle.visibility === 'hidden' || Number(btnStyle.opacity) === 0
  ) {
    lockApplication('Footer brand atau tombol Tentang & Bantuan disembunyikan.');
    return false;
  }
  const txt = footer.textContent || '';
  if (!txt.includes(DEV_INFO.brand)) {
    lockApplication('Identitas brand (KaryaONE ERP) telah diubah.');
    return false;
  }
  return true;
}

export function bindDevFooter(root = document) {
  const btn = root.querySelector('#btn-tentang-pengembang');
  if (btn) {
    btn.onclick = () => openAboutDeveloperModal();
  }
  if (!observerStarted) {
    observerStarted = true;
    const obs = new MutationObserver(() => {
      if (!locked && (document.getElementById('erp-dev-footer') || document.querySelector('.login-wrapper'))) {
        verifyFooterIntegrity();
      }
    });
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true });
    setInterval(() => {
      if (!locked && (document.getElementById('erp-dev-footer') || document.querySelector('.login-wrapper'))) {
        verifyFooterIntegrity();
      }
    }, 2000);
  }
}
