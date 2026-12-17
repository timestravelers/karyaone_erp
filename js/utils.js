export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const SVG_ICONS = {
  // App & Entity Icons
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>`,
  products: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
  crm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  procurement: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`,
  operations: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20"/><path d="M4 20V8l6 4V8l6 4V4h4v16"/></svg>`,
  logistics: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
  projects: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
  finance: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  reports: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  contacts: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  customers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  vendors: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01"/><path d="M9 12v.01"/><path d="M9 15v.01"/></svg>`,
  warehouses: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z"/><path d="M6 18h12"/><path d="M6 14h12"/></svg>`,
  tools: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  vehicles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
  employees: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  administration: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  audit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,

  // UI Chrome & Action Icons
  grid: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="5" r="2"/><circle cx="12" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>`,
  kanban: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="4" height="15" rx="1"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  pivot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  graph: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
  cancel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  form: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  print: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
  next: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
};

export function iconHtml(name, size = 15) {
  const svg = SVG_ICONS[name] || '';
  return `<span style="display:inline-flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;flex-shrink:0;">${svg}</span>`;
}

export function renderAutocompleteField({
  key = '',
  value = '',
  options = [],
  placeholder = 'Ketik untuk mencari...',
  inputClass = 'inline-input',
  disabled = false,
  allowFreeText = false
}) {
  const normalized = options.map((o) => (typeof o === 'object' ? { value: String(o.value ?? ''), label: String(o.label ?? o.value ?? ''), sub: o.sub || '' } : { value: String(o), label: String(o), sub: '' }));
  const matched = normalized.find((o) => o.value === String(value ?? ''));
  const displayVal = matched ? matched.label : (allowFreeText ? String(value ?? '') : '');
  const encodedOpts = escapeHtml(JSON.stringify(normalized));

  return `
    <div class="ac-wrap" data-ac-options="${encodedOpts}" data-ac-free="${allowFreeText ? '1' : '0'}">
      <input type="hidden" class="${escapeHtml(inputClass)}" data-key="${escapeHtml(key)}" value="${escapeHtml(value ?? '')}" ${disabled ? 'disabled' : ''} />
      <input type="text" class="ac-text-input" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(displayVal)}" autocomplete="off" ${disabled ? 'disabled' : ''} />
      ${disabled ? '' : `<button type="button" class="ac-browse-btn" title="Lihat & Cari Semua Data" tabindex="-1">${iconHtml('search', 13)}</button>`}
      <div class="ac-list" style="display:none;"></div>
    </div>
  `;
}

export function openLookupPickerModal({ title = 'Pilih Data', options = [], currentValue = '', onPick }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.style.zIndex = '10050';
  overlay.innerHTML = `
    <div class="modal-card" style="width:min(580px,95vw);max-height:85vh;display:flex;flex-direction:column;">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;">
          ${iconHtml('search', 15)}
          <span>${escapeHtml(title)}</span>
          <span class="badge badge-info ac-lookup-count">${options.length} data</span>
        </div>
        <button type="button" class="btn btn-sm ac-lookup-close">${iconHtml('x', 13)} Tutup</button>
      </div>
      <div style="padding:12px 16px;display:flex;flex-direction:column;gap:10px;overflow:hidden;">
        <input type="text" class="inline-input ac-lookup-search" placeholder="Ketik kata kunci untuk mencari..." autocomplete="off" style="width:100%;" />
        <div class="ac-lookup-list"></div>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  const searchInp = overlay.querySelector('.ac-lookup-search');
  const listEl = overlay.querySelector('.ac-lookup-list');
  const countEl = overlay.querySelector('.ac-lookup-count');
  let filtered = options.slice();
  let activeIdx = -1;

  function renderRows(term) {
    const q = String(term || '').trim().toLowerCase();
    filtered = q
      ? options.filter((o) => o.label.toLowerCase().includes(q) || o.sub.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
      : options.slice();
    countEl.textContent = `${filtered.length} data`;
    activeIdx = filtered.length ? 0 : -1;

    if (!filtered.length) {
      listEl.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:12.5px;">Tidak ada data yang cocok dengan pencarian.</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((o, idx) => {
      const isSelected = String(o.value) === String(currentValue ?? '');
      return `
        <div class="ac-lookup-row ${isSelected ? 'selected' : ''} ${idx === activeIdx ? 'active' : ''}" data-idx="${idx}">
          <span>${escapeHtml(o.label)}</span>
          ${o.sub ? `<span class="ac-item-sub">${escapeHtml(o.sub)}</span>` : ''}
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.ac-lookup-row[data-idx]').forEach((rowEl) => {
      rowEl.onclick = () => {
        const picked = filtered[Number(rowEl.dataset.idx)];
        close();
        if (onPick && picked) onPick(picked);
      };
    });
  }

  function close() {
    overlay.remove();
  }

  overlay.querySelector('.ac-lookup-close').onclick = close;
  overlay.onclick = (e) => { if (e.target === overlay) close(); };

  searchInp.addEventListener('input', () => renderRows(searchInp.value));
  searchInp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (!filtered.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIdx = Math.min(filtered.length - 1, activeIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = Math.max(0, activeIdx - 1);
    } else if (e.key === 'Enter' && activeIdx >= 0 && filtered[activeIdx]) {
      e.preventDefault();
      const picked = filtered[activeIdx];
      close();
      if (onPick) onPick(picked);
      return;
    }
    listEl.querySelectorAll('.ac-lookup-row[data-idx]').forEach((el, i) => {
      el.classList.toggle('active', i === activeIdx);
      if (i === activeIdx) el.scrollIntoView({ block: 'nearest' });
    });
  });

  renderRows('');
  setTimeout(() => searchInp.focus(), 20);
}

export function initAutocompletes(rootEl, onSelectCallback = null) {
  if (!rootEl) return;
  rootEl.querySelectorAll('.ac-wrap').forEach((wrap) => {
    if (wrap.dataset.acReady === '1') return;
    wrap.dataset.acReady = '1';

    let options = [];
    try { options = JSON.parse(wrap.dataset.acOptions || '[]'); } catch (_) {}
    const allowFree = wrap.dataset.acFree === '1';
    const hidden = wrap.querySelector('input[type="hidden"]');
    const textInp = wrap.querySelector('.ac-text-input');
    const browseBtn = wrap.querySelector('.ac-browse-btn');
    const listEl = wrap.querySelector('.ac-list');
    if (!hidden || !textInp || !listEl || textInp.disabled) return;

    let activeIdx = -1;
    let currentMatches = [];

    function renderList(term) {
      const q = String(term || '').trim().toLowerCase();
      if (!q) {
        currentMatches = [];
        activeIdx = -1;
        listEl.innerHTML = '';
        listEl.style.display = 'none';
        return;
      }
      currentMatches = options
        .filter((o) => o.label.toLowerCase().includes(q) || o.sub.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
        .slice(0, 30);
      activeIdx = -1;

      if (!currentMatches.length) {
        listEl.innerHTML = '';
        listEl.style.display = 'none';
        return;
      }

      listEl.innerHTML = currentMatches.map((o, idx) => `
        <div class="ac-item" data-idx="${idx}">
          <span>${escapeHtml(o.label)}</span>
          ${o.sub ? `<span class="ac-item-sub">${escapeHtml(o.sub)}</span>` : ''}
        </div>
      `).join('');
      listEl.querySelectorAll('.ac-item[data-idx]').forEach((itemEl) => {
        itemEl.onmousedown = (e) => {
          e.preventDefault();
          pickOption(currentMatches[Number(itemEl.dataset.idx)]);
        };
      });
      listEl.style.display = 'block';
    }

    function pickOption(opt) {
      if (!opt) return;
      hidden.value = opt.value;
      textInp.value = opt.label;
      listEl.style.display = 'none';
      hidden.dispatchEvent(new Event('change', { bubbles: true }));
      if (onSelectCallback) onSelectCallback(opt, wrap);
    }

    if (browseBtn) {
      browseBtn.onmousedown = (e) => e.preventDefault();
      browseBtn.onclick = () => {
        listEl.style.display = 'none';
        const formGroupLabel = wrap.closest('.form-group')?.querySelector('label')?.textContent?.trim();
        const modalTitle = formGroupLabel || textInp.getAttribute('placeholder') || 'Pilih Data';
        openLookupPickerModal({
          title: modalTitle,
          options,
          currentValue: hidden.value,
          onPick: (opt) => pickOption(opt)
        });
      };
    }

    textInp.addEventListener('input', () => {
      if (allowFree) hidden.value = textInp.value;
      renderList(textInp.value);
    });
    textInp.addEventListener('blur', () => {
      setTimeout(() => { listEl.style.display = 'none'; }, 150);
    });
    textInp.addEventListener('keydown', (e) => {
      if (listEl.style.display === 'none') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = Math.min(currentMatches.length - 1, activeIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = Math.max(0, activeIdx - 1);
      } else if (e.key === 'Enter' && activeIdx >= 0 && currentMatches[activeIdx]) {
        e.preventDefault();
        e.stopPropagation();
        pickOption(currentMatches[activeIdx]);
        return;
      } else if (e.key === 'Escape') {
        listEl.style.display = 'none';
        return;
      }
      listEl.querySelectorAll('.ac-item[data-idx]').forEach((el, i) => {
        el.classList.toggle('active', i === activeIdx);
      });
    });
  });
}

export function openConfirmModal({ title = 'Konfirmasi', message = 'Apakah Anda yakin?', confirmLabel = 'Ya, Lanjutkan', danger = false }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-card" style="width:min(420px,94vw);">
        <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);font-weight:700;">
          ${escapeHtml(title)}
        </div>
        <div style="padding:16px;font-size:13px;color:var(--text-secondary);">
          ${escapeHtml(message)}
        </div>
        <div style="padding:10px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;">
          <button class="btn btn-sm cm-cancel">Batal</button>
          <button class="btn btn-sm ${danger ? 'btn-danger' : 'btn-primary'} cm-ok">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const close = (val) => { overlay.remove(); resolve(val); };
    overlay.querySelector('.cm-cancel').onclick = () => close(false);
    overlay.querySelector('.cm-ok').onclick = () => close(true);
    overlay.onclick = (e) => { if (e.target === overlay) close(false); };
  });
}

export function openPromptModal({ title = 'Input Data', label = 'Nilai', placeholder = '', defaultValue = '' }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal-card" style="width:min(420px,94vw);">
        <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);font-weight:700;">
          ${escapeHtml(title)}
        </div>
        <form class="pm-form" style="padding:16px;">
          <div class="form-group">
            <label>${escapeHtml(label)}</label>
            <input type="text" class="pm-input" value="${escapeHtml(defaultValue)}" placeholder="${escapeHtml(placeholder)}" required />
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
            <button type="button" class="btn btn-sm pm-cancel">Batal</button>
            <button type="submit" class="btn btn-sm btn-primary">Simpan</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(overlay);
    const inp = overlay.querySelector('.pm-input');
    inp.focus();
    const close = (val) => { overlay.remove(); resolve(val); };
    overlay.querySelector('.pm-cancel').onclick = () => close(null);
    overlay.querySelector('.pm-form').onsubmit = (e) => {
      e.preventDefault();
      close(inp.value.trim());
    };
    overlay.onclick = (e) => { if (e.target === overlay) close(null); };
  });
}

export function isActiveProject(p) {
  const st = String(p?.status || 'Active').toLowerCase();
  return !['completed', 'closed', 'cancelled', 'selesai'].includes(st);
}

export const APP_PERMISSION_MAP = {
  dashboard: ['dashboard'],
  'master-data': ['master_data'],
  'crm-sales': ['crm', 'sales'],
  procurement: ['procurement'],
  operations: ['inventory', 'tools', 'consumables', 'workshop'],
  logistics: ['delivery', 'fleet'],
  projects: ['project'],
  finance: ['finance', 'accounting', 'tax'],
  reports: ['reports'],
  contacts: ['master_data'],
  administration: ['users', 'roles', 'audit'],
  settings: ['company']
};

export function hasModuleAccess(user, appId) {
  if (!user) return false;
  if (user.roleCode === 'super_admin') return true;
  const mods = APP_PERMISSION_MAP[appId];
  if (!mods || !mods.length) return true;
  const perms = Array.isArray(user.permissions) ? user.permissions : [];
  return perms.some((p) => {
    if (!p) return false;
    if (typeof p === 'string') {
      return mods.some((m) => p === `${m}:view` || p === `${m}:manage_settings` || p === '*:*');
    }
    return mods.includes(p.module) && (p.action === 'view' || p.action === 'manage_settings');
  });
}
