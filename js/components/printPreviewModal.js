import { apiRequest } from '../api.js';
import { escapeHtml, iconHtml } from '../utils.js';
import { showToast } from './toast.js';

function formatMoney(v) {
  const num = Number(v || 0);
  return 'Rp ' + num.toLocaleString('id-ID');
}

export function formatIdr(v) {
  return formatMoney(v);
}

export function buildPrintableDocumentHtml({
  title = 'Dokumen',
  docType = 'DOCUMENT',
  docNumber = '-',
  docDate = '',
  status = '',
  company = {},
  metaPairs = [],
  columns = [],
  rows = [],
  summaryPairs = [],
  notes = '',
  signatures = [],
  orientation = 'portrait',
  watermark = ''
}) {
  const compName = company?.name || 'KaryaOne ERP';
  const compLegal = company?.legal_name || '';
  const compAddr = company?.address || '-';
  const compPhone = company?.phone || '-';
  const compEmail = company?.email || '-';
  const compNpwp = company?.npwp || '-';
  const letterhead = company?.letterhead_text || '';
  const logoHtml = company?.logo_data
    ? `<img src="${company.logo_data}" alt="Logo" style="max-height:56px;max-width:160px;object-fit:contain;" />`
    : `<div style="width:48px;height:48px;border-radius:8px;background:#0f172a;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px;">${escapeHtml(compName.slice(0, 1).toUpperCase())}</div>`;

  const metaHtml = metaPairs.length
    ? `<div class="doc-meta-grid">${metaPairs.map((m) => `
        <div class="doc-meta-item">
          <span class="doc-meta-label">${escapeHtml(m.label)}</span>
          <span class="doc-meta-val">${escapeHtml(m.value ?? '-')}</span>
        </div>
      `).join('')}</div>`
    : '';

  const thHtml = columns.map((c) => {
    const align = c.align || 'left';
    return `<th style="text-align:${align};${c.width ? `width:${c.width};` : ''}">${escapeHtml(c.label)}</th>`;
  }).join('');

  const tbodyHtml = rows.length
    ? rows.map((r, idx) => `
        <tr>
          ${columns.map((c) => {
            const align = c.align || 'left';
            const raw = c.key === '__no' ? (idx + 1) : (r[c.key] ?? '-');
            const val = c.format ? c.format(raw, r, idx) : escapeHtml(raw);
            return `<td style="text-align:${align};">${val}</td>`;
          }).join('')}
        </tr>
      `).join('')
    : `<tr><td colspan="${Math.max(1, columns.length)}" style="text-align:center;color:#64748b;padding:18px;">Tidak ada data baris</td></tr>`;

  const summaryHtml = summaryPairs.length
    ? `<div class="doc-summary-wrap">
        <table class="doc-summary-table">
          ${summaryPairs.map((s) => `
            <tr class="${s.highlight ? 'doc-summary-total' : ''}">
              <td>${escapeHtml(s.label)}</td>
              <td style="text-align:right;">${escapeHtml(s.value)}</td>
            </tr>
          `).join('')}
        </table>
      </div>`
    : '';

  const notesHtml = notes
    ? `<div class="doc-notes"><strong>Catatan / Keterangan:</strong><p>${escapeHtml(notes)}</p></div>`
    : '';

  const sigHtml = signatures.length
    ? `<div class="doc-sig-grid" style="grid-template-columns:repeat(${signatures.length}, 1fr);">
        ${signatures.map((sig) => `
          <div class="doc-sig-box">
            <div class="doc-sig-role">${escapeHtml(sig.role || sig)}</div>
            <div class="doc-sig-space"></div>
            <div class="doc-sig-line">(${escapeHtml(sig.name || '....................................')})</div>
          </div>
        `).join('')}
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} - ${escapeHtml(docNumber)}</title>
  <style>
    @page { size: A4 ${orientation === 'landscape' ? 'landscape' : 'portrait'}; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
      color: #0f172a;
      background: #fff;
      font-size: 12px;
      line-height: 1.45;
    }
    .doc-sheet {
      position: relative;
      width: 100%;
      max-width: ${orientation === 'landscape' ? '1060px' : '790px'};
      margin: 0 auto;
      padding: 8px 4px;
    }
    .doc-watermark {
      position: fixed;
      top: 44%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-24deg);
      font-size: 64px;
      font-weight: 800;
      color: rgba(15, 23, 42, 0.05);
      pointer-events: none;
      letter-spacing: 6px;
      text-transform: uppercase;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
    }
    .doc-company {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .doc-company-name {
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 2px;
    }
    .doc-company-sub {
      font-size: 11px;
      color: #475569;
      margin: 0;
    }
    .doc-title-box {
      text-align: right;
      min-width: 210px;
    }
    .doc-type-badge {
      display: inline-block;
      background: #0f172a;
      color: #fff;
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.06em;
      padding: 3px 9px;
      border-radius: 4px;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .doc-number {
      font-size: 15px;
      font-weight: 800;
      color: #0f172a;
    }
    .doc-date {
      font-size: 11px;
      color: #475569;
      margin-top: 2px;
    }
    .doc-status {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 700;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #334155;
    }
    .doc-meta-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px 18px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 12px;
      margin-bottom: 14px;
    }
    .doc-meta-item {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      font-size: 11.5px;
      border-bottom: 1px dashed #e2e8f0;
      padding-bottom: 3px;
    }
    .doc-meta-label {
      color: #64748b;
      font-weight: 600;
    }
    .doc-meta-val {
      color: #0f172a;
      font-weight: 600;
      text-align: right;
    }
    table.doc-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
    }
    table.doc-table th {
      background: #0f172a;
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      padding: 7px 8px;
      border: 1px solid #0f172a;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    table.doc-table td {
      padding: 6px 8px;
      border: 1px solid #cbd5e1;
      font-size: 11.5px;
      vertical-align: top;
    }
    table.doc-table tbody tr:nth-child(even) td {
      background: #f8fafc;
    }
    .doc-summary-wrap {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 14px;
    }
    .doc-summary-table {
      width: 280px;
      border-collapse: collapse;
    }
    .doc-summary-table td {
      padding: 5px 8px;
      border: 1px solid #cbd5e1;
      font-size: 11.5px;
    }
    .doc-summary-total td {
      background: #f1f5f9;
      font-weight: 800;
      font-size: 12.5px;
      color: #0f172a;
    }
    .doc-notes {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 18px;
      font-size: 11.5px;
    }
    .doc-notes p {
      margin: 4px 0 0;
      color: #334155;
      white-space: pre-wrap;
    }
    .doc-sig-grid {
      display: grid;
      gap: 18px;
      margin-top: 22px;
      page-break-inside: avoid;
    }
    .doc-sig-box {
      text-align: center;
      font-size: 11.5px;
    }
    .doc-sig-role {
      font-weight: 700;
      color: #334155;
    }
    .doc-sig-space {
      height: 54px;
    }
    .doc-sig-line {
      border-top: 1px solid #475569;
      padding-top: 4px;
      font-size: 11px;
      color: #0f172a;
    }
    .doc-footer {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
    }
  </style>
</head>
<body>
  ${watermark ? `<div class="doc-watermark">${escapeHtml(watermark)}</div>` : ''}
  <div class="doc-sheet">
    <div class="doc-header">
      <div class="doc-company">
        ${logoHtml}
        <div>
          <h1 class="doc-company-name">${escapeHtml(compName)}</h1>
          ${compLegal ? `<p class="doc-company-sub">${escapeHtml(compLegal)}</p>` : ''}
          <p class="doc-company-sub">${escapeHtml(compAddr)}</p>
          <p class="doc-company-sub">Telp: ${escapeHtml(compPhone)} | Email: ${escapeHtml(compEmail)} | NPWP: ${escapeHtml(compNpwp)}</p>
          ${letterhead ? `<p class="doc-company-sub">${escapeHtml(letterhead)}</p>` : ''}
        </div>
      </div>
      <div class="doc-title-box">
        <div class="doc-type-badge">${escapeHtml(docType)}</div>
        <div class="doc-number">${escapeHtml(docNumber || title)}</div>
        ${docDate ? `<div class="doc-date">Tanggal: ${escapeHtml(String(docDate).slice(0, 10))}</div>` : ''}
        ${status ? `<div class="doc-status">${escapeHtml(status)}</div>` : ''}
      </div>
    </div>

    ${metaHtml}

    <table class="doc-table">
      <thead><tr>${thHtml}</tr></thead>
      <tbody>${tbodyHtml}</tbody>
    </table>

    ${summaryHtml}
    ${notesHtml}
    ${sigHtml}

    <div class="doc-footer">
      <span>Dicetak dari KaryaONE ERP</span>
      <span>Waktu Cetak: ${escapeHtml(new Date().toLocaleString('id-ID'))}</span>
    </div>
  </div>
</body>
</html>`;
}

export async function openPrintPreviewModal(options) {
  const existing = document.getElementById('erp-print-preview-overlay');
  if (existing) existing.remove();

  let company = options.company;
  if (!company) {
    try {
      const res = await apiRequest('/api/v1/company/settings');
      company = res.data || {};
    } catch (_) {
      company = {};
    }
  }

  let orientation = options.orientation || 'portrait';

  const overlay = document.createElement('div');
  overlay.id = 'erp-print-preview-overlay';
  overlay.className = 'modal-overlay';

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(1040px,96vw);max-height:92vh;display:flex;flex-direction:column;">
      <div style="padding:12px 18px;border-bottom:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--bg-muted);">
        <div style="display:flex;align-items:center;gap:8px;">
          ${iconHtml('print', 17)}
          <strong style="font-size:15px;">Preview PDF &amp; Cetak: ${escapeHtml(options.title || options.docNumber || 'Dokumen')}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm pp-orient-btn" data-orient="portrait">Portrait A4</button>
          <button type="button" class="btn btn-sm pp-orient-btn" data-orient="landscape">Landscape A4</button>
          <button type="button" class="btn btn-sm pp-dl-html">${iconHtml('download', 14)} Download HTML</button>
          <button type="button" class="btn btn-sm btn-primary pp-print-btn">${iconHtml('print', 14)} Print / Save PDF</button>
          <button type="button" class="btn btn-sm pp-close-btn">${iconHtml('cancel', 13)} Tutup</button>
        </div>
      </div>
      <div style="flex:1;overflow:auto;background:#cbd5e1;padding:20px;">
        <iframe class="pp-iframe" title="PDF Preview" style="display:block;margin:0 auto;background:#fff;border:none;box-shadow:0 8px 30px rgba(15,23,42,0.28);border-radius:4px;min-height:760px;"></iframe>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const iframe = overlay.querySelector('.pp-iframe');

  function renderPreview() {
    const html = buildPrintableDocumentHtml({ ...options, company, orientation });
    iframe.style.width = orientation === 'landscape' ? '1040px' : '794px';
    iframe.srcdoc = html;
    overlay.querySelectorAll('.pp-orient-btn').forEach((b) => {
      b.classList.toggle('btn-primary', b.dataset.orient === orientation);
    });
    return html;
  }

  let currentHtml = renderPreview();

  overlay.querySelectorAll('.pp-orient-btn').forEach((btn) => {
    btn.onclick = () => {
      orientation = btn.dataset.orient;
      currentHtml = renderPreview();
    };
  });

  overlay.querySelector('.pp-print-btn').onclick = () => {
    const win = window.open('', '_blank', 'width=980,height=780');
    if (win) {
      win.document.open();
      win.document.write(currentHtml);
      win.document.close();
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (_) {}
      }, 250);
    } else {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (_) {
        showToast('Izinkan pop-up browser untuk mencetak atau Save as PDF', 'error');
      }
    }
  };

  overlay.querySelector('.pp-dl-html').onclick = () => {
    const blob = new Blob([currentHtml], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = String(options.docNumber || options.title || 'dokumen').replace(/[^a-zA-Z0-9_-]+/g, '_');
    a.download = `${safeName}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('File HTML siap cetak diunduh', 'success');
  };

  overlay.querySelector('.pp-close-btn').onclick = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
}
