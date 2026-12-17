import { escapeHtml } from '../utils.js';

const TITLE_MAP = {
  success: 'Berhasil',
  error: 'Terjadi Kesalahan',
  warning: 'Akses Dibatasi',
  info: 'Informasi'
};

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const msgStr = String(message || '');
  const resolvedType = (type === 'error' && /akses ditolak|hak akses/i.test(msgStr)) ? 'warning' : type;
  const title = TITLE_MAP[resolvedType] || TITLE_MAP.info;
  const cleanMsg = msgStr.replace(/^Akses ditolak:\s*/i, '');

  const el = document.createElement('div');
  el.className = `toast ${resolvedType}`;
  el.innerHTML = `
    <div class="toast-body">
      <div class="toast-title">${escapeHtml(title)}</div>
      <div class="toast-msg">${escapeHtml(cleanMsg)}</div>
    </div>
    <button type="button" class="toast-close" aria-label="Tutup">&times;</button>
  `;
  const closeBtn = el.querySelector('.toast-close');
  if (closeBtn) closeBtn.onclick = () => el.remove();
  container.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, 4200);
}
