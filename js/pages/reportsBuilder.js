import { apiRequest } from '../api.js';
import { showToast } from '../components/toast.js';
import { escapeHtml, openPromptModal, iconHtml } from '../utils.js';
import { openPrintPreviewModal, formatIdr } from '../components/printPreviewModal.js';

export async function renderReportsDesignerPage(container) {
  const [tplRes, formsRes, schemaRes, compRes] = await Promise.all([
    apiRequest('/api/v1/dynamic/report-templates'),
    apiRequest('/api/v1/dynamic/forms'),
    apiRequest('/api/v1/dynamic/db-schema'),
    apiRequest('/api/v1/company/settings').catch(() => ({ data: {} }))
  ]);

  const templates = tplRes.data || [];
  const forms = formsRes.data || [];
  const dbTables = schemaRes.data || [];
  const company = compRes.data || {};
  const companyLogoUrl = company.logo_data || './assets/karyaone-logo.jpg';

  const defaultTable = dbTables.find((t) => t.table_name === 'purchase_orders') || dbTables[0] || { table_name: 'products', columns: [] };

  const state = {
    editingTemplateId: null,
    code: 'RPT-CUSTOM-01',
    name: 'Laporan Custom Purchase Order',
    docType: 'KARYAONE REPORT',
    orientation: 'Portrait',
    paperSize: 'A4',
    tableName: defaultTable.table_name,
    notes: '',
    signaturesText: 'Dibuat Oleh, Diperiksa Oleh, Disetujui Oleh',
    includeLogo: true,
    editorMode: 'visual', // 'visual' | 'code'
    customHtml: '',
    customHtmlDirty: false,
    fields: defaultTable.columns.slice(0, 5).map((c) => ({
      name: c.name,
      label: c.name.replace(/_/g, ' ').toUpperCase(),
      align: /amount|total|price|cost|qty|quantity|budget/i.test(c.name) ? 'right' : 'left',
      format: /amount|total|price|cost|budget|loss/i.test(c.name) ? 'currency' : (/date|_at$/i.test(c.name) ? 'date' : 'text'),
      sum: /amount|total|cost|budget|loss/i.test(c.name)
    })),
    selectedFieldIdx: 0,
    schemaSearch: '',
    expandedTable: defaultTable.table_name,
    previewRows: [],
    selectedReport: 'procurement_summary',
    presetRows: []
  };

  function formatCellValue(val, field) {
    if (val === null || val === undefined || val === '') return '-';
    if (field.format === 'currency') return formatIdr(val);
    if (field.format === 'number') return Number(val || 0).toLocaleString('id-ID');
    if (field.format === 'date') return escapeHtml(String(val).slice(0, 10));
    return escapeHtml(val);
  }

  function generateReportHtmlFromState() {
    const sigs = state.signaturesText.split(',').map((s) => s.trim()).filter(Boolean);
    const sumFields = state.fields.filter((f) => f.sum);
    const rowsHtml = state.previewRows.length
      ? state.previewRows.slice(0, 30).map((r, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            ${state.fields.map((f) => `<td style="text-align:${f.align};">${formatCellValue(r[f.name], f)}</td>`).join('')}
          </tr>`).join('')
      : `<tr><td colspan="${state.fields.length + 1}" style="text-align:center;color:#64748b;padding:16px;">Belum ada data pada tabel ${escapeHtml(state.tableName)}</td></tr>`;

    const summaryHtml = sumFields.length ? `
      <div class="ko-summary">
        ${sumFields.map((f) => {
          const total = state.previewRows.reduce((acc, r) => acc + Number(r[f.name] || 0), 0);
          return `<div><strong>Total ${escapeHtml(f.label)}:</strong> ${f.format === 'currency' ? formatIdr(total) : total.toLocaleString('id-ID')}</div>`;
        }).join('')}
      </div>` : '';

    return `<style>
  .ko-sheet { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; padding: 20px; background: #ffffff; }
  .ko-hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 14px; }
  .ko-brand { display: flex; align-items: center; gap: 12px; }
  .ko-logo { max-height: 54px; max-width: 140px; object-fit: contain; border-radius: 6px; }
  .ko-badge { background: #1e293b; color: #fff; padding: 4px 10px; border-radius: 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; }
  .ko-tbl { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
  .ko-tbl th { background: #f1f5f9; border: 1px solid #cbd5e1; padding: 7px 8px; font-weight: 700; }
  .ko-tbl td { border: 1px solid #cbd5e1; padding: 6px 8px; }
  .ko-summary { margin-top: 12px; padding: 10px 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; display: flex; gap: 20px; flex-wrap: wrap; font-size: 12.5px; }
  .ko-sigs { display: grid; grid-template-columns: repeat(${Math.max(1, sigs.length)}, 1fr); gap: 20px; margin-top: 28px; text-align: center; font-size: 12px; }
  .ko-sig-line { margin-top: 48px; border-top: 1px solid #334155; padding-top: 4px; }
</style>
<div class="ko-sheet">
  <div class="ko-hdr">
    <div class="ko-brand">
      ${state.includeLogo ? `<img src="${escapeHtml(companyLogoUrl)}" alt="Logo Perusahaan" class="ko-logo" />` : ''}
      <div>
        <div style="font-size:15px;font-weight:800;">${escapeHtml(company.name || 'KaryaOne ERP')}</div>
        <div style="font-size:11px;color:#475569;">${escapeHtml(company.address || 'Alamat Perusahaan')}</div>
      </div>
    </div>
    <div style="text-align:right;">
      <span class="ko-badge">${escapeHtml(state.docType || 'KARYAONE REPORT')}</span>
      <h2 style="margin:6px 0 2px;font-size:16px;">${escapeHtml(state.name)}</h2>
      <div style="font-size:11px;color:#475569;">Kode: ${escapeHtml(state.code)} &bull; ${escapeHtml(state.paperSize)} ${escapeHtml(state.orientation)}</div>
    </div>
  </div>
  <table class="ko-tbl">
    <thead>
      <tr>
        <th style="width:36px;text-align:center;">No</th>
        ${state.fields.map((f) => `<th style="text-align:${f.align};">${escapeHtml(f.label)}</th>`).join('')}
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  ${summaryHtml}
  ${state.notes ? `<p style="margin-top:12px;font-size:12px;color:#334155;"><strong>Catatan:</strong> ${escapeHtml(state.notes)}</p>` : ''}
  ${sigs.length ? `<div class="ko-sigs">${sigs.map((role) => `<div><div>${escapeHtml(role)}</div><div class="ko-sig-line">( .................... )</div></div>`).join('')}</div>` : ''}
</div>`;
  }

  async function fetchDesignerPreview() {
    if (!state.tableName || !state.fields.length) {
      state.previewRows = [];
      return;
    }
    try {
      const res = await apiRequest('/api/v1/dynamic/designer-query', {
        method: 'POST',
        body: {
          table_name: state.tableName,
          columns: state.fields.map((f) => f.name),
          limit: 50
        }
      });
      state.previewRows = res.data?.rows || [];
    } catch (_) {
      state.previewRows = [];
    }
  }

  async function fetchPresetReport() {
    try {
      const repRes = await apiRequest(`/api/v1/dynamic/reports/${encodeURIComponent(state.selectedReport)}`);
      state.presetRows = repRes.data || [];
    } catch (_) {
      state.presetRows = [];
    }
  }

  await Promise.all([fetchDesignerPreview(), fetchPresetReport()]);
  state.customHtml = generateReportHtmlFromState();

  function addFieldToReport(tableName, colName) {
    if (state.tableName !== tableName) {
      state.tableName = tableName;
      state.fields = [];
    }
    if (!state.fields.some((f) => f.name === colName)) {
      state.fields.push({
        name: colName,
        label: colName.replace(/_/g, ' ').toUpperCase(),
        align: /amount|total|price|cost|qty|quantity|budget|loss/i.test(colName) ? 'right' : 'left',
        format: /amount|total|price|cost|budget|loss/i.test(colName) ? 'currency' : (/date|_at$/i.test(colName) ? 'date' : 'text'),
        sum: /amount|total|cost|budget|loss/i.test(colName)
      });
      state.selectedFieldIdx = state.fields.length - 1;
    }
  }

  function buildPrintOptionsFromState() {
    const cols = [
      { key: '__no', label: 'No', align: 'center', width: '40px' },
      ...state.fields.map((f) => ({
        key: f.name,
        label: f.label || f.name,
        align: f.align || 'left',
        format: (v) => formatCellValue(v, f)
      }))
    ];
    const summaryPairs = state.fields
      .filter((f) => f.sum)
      .map((f) => {
        const total = state.previewRows.reduce((acc, r) => acc + Number(r[f.name] || 0), 0);
        return {
          label: `Total ${f.label}`,
          value: f.format === 'currency' ? formatIdr(total) : total.toLocaleString('id-ID'),
          highlight: true
        };
      });
    const signatures = state.signaturesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((role) => ({ role }));

    return {
      title: state.name,
      docType: state.docType || 'KARYAONE REPORT',
      docNumber: state.code || 'RPT-01',
      docDate: new Date().toISOString().slice(0, 10),
      orientation: String(state.orientation).toLowerCase() === 'landscape' ? 'landscape' : 'portrait',
      metaPairs: [
        { label: 'Sumber Tabel', value: state.tableName },
        { label: 'Jumlah Baris', value: `${state.previewRows.length} record` }
      ],
      columns: cols,
      rows: state.previewRows,
      summaryPairs,
      notes: state.notes,
      signatures
    };
  }

  function openCustomHtmlPrintWindow(htmlContent) {
    const w = window.open('', '_blank', 'width=960,height=720');
    if (!w) return showToast('Popup diblokir browser. Izinkan popup untuk cetak.', 'error');
    const pageSize = `${state.paperSize || 'A4'} ${String(state.orientation || 'Portrait').toLowerCase()}`;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(state.name)}</title><style>@page { size: ${pageSize}; margin: 12mm; } body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; }</style></head><body>${htmlContent}<script>window.onload = function() { window.print(); };</script></body></html>`);
    w.document.close();
  }

  function syncWysiwygIfClean() {
    if (!state.customHtmlDirty) {
      state.customHtml = generateReportHtmlFromState();
    }
  }

  function render() {
    syncWysiwygIfClean();
    const q = state.schemaSearch.trim().toLowerCase();
    const filteredTables = dbTables.filter((t) =>
      !q || t.table_name.toLowerCase().includes(q) || t.columns.some((c) => c.name.toLowerCase().includes(q))
    );
    const activeField = state.fields[state.selectedFieldIdx] || null;

    container.innerHTML = `
      <div class="card">
        <div class="toolbar" style="flex-wrap:wrap;gap:10px;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${iconHtml('reports', 18)}
            <div>
              <h3 style="margin:0;font-size:16px;">KaryaOne Report Studio (WYSIWYG &amp; HTML/CSS Code Designer)</h3>
              <span style="font-size:11.5px;color:var(--text-muted);">Drag field database atau Logo Perusahaan, ketik &amp; edit langsung secara WYSIWYG, atau ubah kode HTML/CSS lalu simpan</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm" id="cr-new-btn">Reset / Baru</button>
            <button class="btn btn-sm btn-success" id="cr-save-btn">${iconHtml('save', 14)} ${state.editingTemplateId ? 'Update Template' : 'Simpan Template'}</button>
            <button class="btn btn-sm btn-primary" id="cr-preview-btn">${iconHtml('print', 14)} Preview PDF / Cetak</button>
          </div>
        </div>

        <div class="tabs-bar" style="margin-top:8px;">
          <button class="tab-pill ${state.editorMode === 'visual' ? 'active' : ''}" data-rmode="visual">1. Visual WYSIWYG Designer</button>
          <button class="tab-pill ${state.editorMode === 'code' ? 'active' : ''}" data-rmode="code">2. Live Code Editor (HTML / CSS)</button>
        </div>

        <div style="display:grid;grid-template-columns:280px 1fr;gap:14px;align-items:start;margin-top:10px;">
          <!-- LEFT: ELEMEN DESAIN + DATABASE FIELD EXPLORER -->
          <div style="border:1px solid var(--border-color);border-radius:10px;background:var(--bg-surface-2);overflow:hidden;max-height:760px;display:flex;flex-direction:column;">
            <div style="padding:10px 12px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);">
              <strong style="font-size:12px;display:block;margin-bottom:6px;">Elemen Desain (Drag ke Kanvas)</strong>
              <div id="cr-drag-logo" draggable="true" style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border-radius:6px;background:var(--bg-surface);border:1px dashed var(--accent);cursor:grab;font-size:12px;">
                <span style="display:flex;align-items:center;gap:6px;">
                  <img src="${escapeHtml(companyLogoUrl)}" alt="Logo" style="width:20px;height:20px;object-fit:contain;border-radius:3px;" />
                  <span>Logo Perusahaan</span>
                </span>
                <button type="button" class="btn btn-sm" id="cr-toggle-logo" style="padding:1px 6px;font-size:11px;">${state.includeLogo ? 'Aktif' : '+ Pasang'}</button>
              </div>
            </div>
            <div style="padding:10px 12px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);">
              <strong style="font-size:12.5px;display:block;margin-bottom:6px;">Database Fields (${dbTables.length} Tabel)</strong>
              <input type="text" id="cr-schema-search" class="inline-input" placeholder="Cari tabel atau kolom..." value="${escapeHtml(state.schemaSearch)}" />
            </div>
            <div style="overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:4px;">
              ${filteredTables.map((t) => {
                const isExpanded = state.expandedTable === t.table_name || Boolean(q);
                const cols = q ? t.columns.filter((c) => t.table_name.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) : t.columns;
                return `
                  <div style="border:1px solid var(--border-color);border-radius:6px;background:var(--bg-surface);">
                    <div class="cr-tbl-hdr" data-tbl="${escapeHtml(t.table_name)}" style="padding:6px 8px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;background:${state.tableName === t.table_name ? 'var(--accent-soft)' : 'transparent'};">
                      <span>${escapeHtml(t.table_name)}</span>
                      <span style="font-size:10.5px;color:var(--text-muted);">${t.columns.length}</span>
                    </div>
                    ${isExpanded ? `
                      <div style="padding:4px 6px 6px;display:flex;flex-direction:column;gap:3px;border-top:1px solid var(--border-color);">
                        ${cols.map((c) => `
                          <div class="cr-drag-field" draggable="true" data-tbl="${escapeHtml(t.table_name)}" data-col="${escapeHtml(c.name)}"
                               style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;border-radius:4px;font-size:11.5px;cursor:grab;background:var(--bg-surface-2);border:1px dashed var(--border-color);">
                            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(c.name)}</span>
                            <span style="display:flex;align-items:center;gap:4px;">
                              <span style="font-size:10px;color:var(--text-muted);">${escapeHtml(c.type)}</span>
                              <button type="button" class="btn btn-sm cr-quick-add" data-tbl="${escapeHtml(t.table_name)}" data-col="${escapeHtml(c.name)}" style="padding:0 5px;font-size:11px;line-height:1.3;" title="Tambahkan ke Laporan">+</button>
                            </span>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- RIGHT: KARYAONE REPORT STUDIO DESIGNER -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <!-- Report Properties Bar -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;padding:12px;border:1px solid var(--border-color);border-radius:10px;background:var(--bg-surface-2);">
              <div>
                <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Nama Laporan</label>
                <input type="text" id="cr-name" class="inline-input" value="${escapeHtml(state.name)}" />
              </div>
              <div>
                <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Kode Template</label>
                <input type="text" id="cr-code" class="inline-input" value="${escapeHtml(state.code)}" />
              </div>
              <div>
                <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Badge Judul</label>
                <input type="text" id="cr-doctype" class="inline-input" value="${escapeHtml(state.docType)}" />
              </div>
              <div>
                <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Ukuran Kertas</label>
                <select id="cr-paper" class="inline-input">
                  <option value="A4" ${state.paperSize === 'A4' ? 'selected' : ''}>A4</option>
                  <option value="Letter" ${state.paperSize === 'Letter' ? 'selected' : ''}>Letter</option>
                  <option value="F4" ${state.paperSize === 'F4' ? 'selected' : ''}>F4 / Folio</option>
                </select>
              </div>
              <div>
                <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Orientasi</label>
                <select id="cr-orient" class="inline-input">
                  <option value="Portrait" ${state.orientation === 'Portrait' ? 'selected' : ''}>Portrait</option>
                  <option value="Landscape" ${state.orientation === 'Landscape' ? 'selected' : ''}>Landscape</option>
                </select>
              </div>
            </div>

            ${state.editorMode === 'visual' ? `
              <!-- BAND: PAGE HEADER / DROP ZONE -->
              <div id="cr-dropzone" style="border:2px dashed var(--accent);border-radius:10px;padding:12px;background:var(--bg-surface);">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="font-size:12.5px;">Kolom Tabel (Sumber: <code>${escapeHtml(state.tableName)}</code>)</strong>
                  <span style="font-size:11px;color:var(--text-muted);">Drag field dari panel kiri ke sini, atau klik chip untuk edit kolom</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;min-height:38px;align-items:center;">
                  ${state.fields.length ? state.fields.map((f, idx) => `
                    <div class="cr-col-chip ${state.selectedFieldIdx === idx ? 'btn-primary' : ''}" draggable="true" data-fidx="${idx}"
                         style="display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:6px;border:1px solid var(--border-color);cursor:pointer;font-size:12px;${state.selectedFieldIdx === idx ? '' : 'background:var(--bg-surface-2);'}">
                      <span>${escapeHtml(f.label)}</span>
                      <span style="font-size:10px;opacity:0.75;">(${escapeHtml(f.name)})</span>
                      <button type="button" class="cr-col-del" data-fidx="${idx}" style="border:none;background:transparent;color:inherit;cursor:pointer;font-weight:700;padding:0 2px;" title="Hapus Kolom">&times;</button>
                    </div>
                  `).join('') : '<span style="color:var(--text-muted);font-size:12px;">Tarik (drag) field dari Database Explorer ke kotak ini...</span>'}
                </div>

                ${activeField ? `
                  <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border-color);display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;align-items:end;">
                    <div>
                      <label style="font-size:11px;font-weight:600;display:block;margin-bottom:2px;">Label Header Kolom</label>
                      <input type="text" id="cr-f-label" class="inline-input" value="${escapeHtml(activeField.label)}" />
                    </div>
                    <div>
                      <label style="font-size:11px;font-weight:600;display:block;margin-bottom:2px;">Format Tampilan</label>
                      <select id="cr-f-format" class="inline-input">
                        <option value="text" ${activeField.format === 'text' ? 'selected' : ''}>Teks Biasa</option>
                        <option value="currency" ${activeField.format === 'currency' ? 'selected' : ''}>Rupiah (Rp)</option>
                        <option value="number" ${activeField.format === 'number' ? 'selected' : ''}>Angka</option>
                        <option value="date" ${activeField.format === 'date' ? 'selected' : ''}>Tanggal</option>
                      </select>
                    </div>
                    <div>
                      <label style="font-size:11px;font-weight:600;display:block;margin-bottom:2px;">Perataan (Align)</label>
                      <select id="cr-f-align" class="inline-input">
                        <option value="left" ${activeField.align === 'left' ? 'selected' : ''}>Kiri</option>
                        <option value="center" ${activeField.align === 'center' ? 'selected' : ''}>Tengah</option>
                        <option value="right" ${activeField.align === 'right' ? 'selected' : ''}>Kanan</option>
                      </select>
                    </div>
                    <label style="display:flex;align-items:center;gap:6px;font-size:12px;padding-bottom:6px;cursor:pointer;">
                      <input type="checkbox" id="cr-f-sum" ${activeField.sum ? 'checked' : ''} />
                      <span>Hitung Total (SUM)</span>
                    </label>
                  </div>
                ` : ''}
              </div>

              <!-- WYSIWYG DOCUMENT CANVAS -->
              <div style="border:1px solid var(--border-color);border-radius:10px;overflow:hidden;background:var(--bg-surface);">
                <div style="padding:8px 12px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                  <strong style="font-size:12.5px;">Kanvas WYSIWYG (Klik langsung di bawah untuk mengetik / edit teks &amp; layout)</strong>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm cr-fmt" data-cmd="bold" title="Bold"><strong>B</strong></button>
                    <button type="button" class="btn btn-sm cr-fmt" data-cmd="italic" title="Italic"><em>I</em></button>
                    <button type="button" class="btn btn-sm cr-fmt" data-cmd="underline" title="Underline"><u>U</u></button>
                    <button type="button" class="btn btn-sm cr-fmt" data-cmd="justifyLeft" title="Rata Kiri">Kiri</button>
                    <button type="button" class="btn btn-sm cr-fmt" data-cmd="justifyCenter" title="Rata Tengah">Tengah</button>
                    <button type="button" class="btn btn-sm cr-fmt" data-cmd="justifyRight" title="Rata Kanan">Kanan</button>
                    <button type="button" class="btn btn-sm" id="cr-insert-logo-btn">+ Sisipkan Logo</button>
                    <button type="button" class="btn btn-sm" id="cr-reset-wysiwyg">Sync Ulang dari Band</button>
                  </div>
                </div>
                <div id="cr-wysiwyg-canvas" contenteditable="true"
                     style="min-height:320px;max-height:460px;overflow:auto;background:#ffffff;color:#0f172a;padding:10px;outline:none;">
                  ${state.customHtml}
                </div>
              </div>

              <!-- BAND: REPORT FOOTER & SIGNATURES -->
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border:1px solid var(--border-color);border-radius:10px;background:var(--bg-surface-2);">
                <div>
                  <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Blok Tanda Tangan (pisahkan dengan koma)</label>
                  <input type="text" id="cr-sigs" class="inline-input" value="${escapeHtml(state.signaturesText)}" />
                </div>
                <div>
                  <label style="font-size:11px;font-weight:600;display:block;margin-bottom:3px;">Catatan Footer Laporan</label>
                  <input type="text" id="cr-notes" class="inline-input" value="${escapeHtml(state.notes)}" placeholder="Catatan tambahan di bagian bawah laporan..." />
                </div>
              </div>
            ` : `
              <!-- LIVE CODE EDITOR (HTML / CSS) -->
              <div style="border:1px solid var(--border-color);border-radius:10px;overflow:hidden;background:var(--bg-surface);">
                <div style="padding:8px 12px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                  <strong style="font-size:12.5px;">Live Code Editor (HTML &amp; CSS)</strong>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-sm" id="cr-code-reset">Generate Ulang dari Band</button>
                    <button type="button" class="btn btn-sm btn-primary" id="cr-code-apply">Terapkan &amp; Lihat Visual</button>
                  </div>
                </div>
                <textarea id="cr-code-editor" spellcheck="false"
                          style="width:100%;min-height:420px;padding:12px;border:none;font-family:'Fira Code',Consolas,monospace;font-size:12.5px;line-height:1.5;background:#0f172a;color:#e2e8f0;resize:vertical;box-sizing:border-box;">${escapeHtml(state.customHtml)}</textarea>
              </div>
            `}
          </div>
        </div>
      </div>

      <!-- SAVED TEMPLATES -->
      <div class="card">
        <div class="toolbar">
          <h3 style="margin:0;">Daftar Template Dokumen &amp; KaryaOne Reports</h3>
        </div>
        <div class="table-wrap">
          <table class="erp-table">
            <thead><tr><th>Kode</th><th>Nama Template</th><th>Modul / Tabel</th><th>Kertas</th><th>Versi</th><th>Aksi</th></tr></thead>
            <tbody>
              ${templates.map((t, i) => `
                <tr>
                  <td><strong>${escapeHtml(t.code)}</strong></td>
                  <td>${escapeHtml(t.name)}</td>
                  <td>${escapeHtml(t.module_name)}</td>
                  <td>${escapeHtml(t.paper_size)} (${escapeHtml(t.orientation)})</td>
                  <td>v${escapeHtml(t.version)}</td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-sm btn-edit-tpl" data-idx="${i}">${iconHtml('edit', 13)} Edit di Studio</button>
                    <button class="btn btn-sm btn-preview-tpl" data-idx="${i}">${iconHtml('eye', 13)} Preview PDF</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- PRESET INTEGRATED REPORTS -->
      <div class="card">
        <div class="toolbar">
          <h3 style="margin:0;">Pusat Laporan Terintegrasi (Preset Cepat)</h3>
          <div style="display:flex;gap:8px;">
            <select id="rep-key" style="padding:7px;border-radius:8px;border:1px solid var(--border-color);background:var(--bg-surface-2);color:var(--text-primary);">
              <option value="procurement_summary" ${state.selectedReport === 'procurement_summary' ? 'selected' : ''}>Procurement Summary</option>
              <option value="sales_summary" ${state.selectedReport === 'sales_summary' ? 'selected' : ''}>Sales Summary</option>
              <option value="stock_balance" ${state.selectedReport === 'stock_balance' ? 'selected' : ''}>Inventory Stock Balance</option>
              <option value="tools_register" ${state.selectedReport === 'tools_register' ? 'selected' : ''}>Tools Register</option>
              <option value="fleet_utilization" ${state.selectedReport === 'fleet_utilization' ? 'selected' : ''}>Fleet Utilization</option>
              <option value="project_budget" ${state.selectedReport === 'project_budget' ? 'selected' : ''}>Project Budget Summary</option>
              <option value="tax_reconciliation" ${state.selectedReport === 'tax_reconciliation' ? 'selected' : ''}>Tax Reconciliation</option>
            </select>
            <button class="btn btn-primary btn-sm" id="btn-print-rep">${iconHtml('print', 14)} Preview PDF / Cetak</button>
          </div>
        </div>
        <div id="rep-table-wrap" class="table-wrap"></div>
      </div>

      <!-- DYNAMIC FORM BUILDER -->
      <div class="card">
        <div class="toolbar">
          <h3 style="margin:0;">Dynamic Form Builder &amp; Custom Fields</h3>
          <button class="btn btn-primary btn-sm" id="btn-add-cf">+ Tambah Custom Field</button>
        </div>
        <div class="table-wrap">
          <table class="erp-table">
            <thead><tr><th>Form Code</th><th>Nama Form</th><th>Target Modul</th><th>Jumlah Custom Field</th></tr></thead>
            <tbody>
              ${forms.map((f) => `<tr><td><code>${escapeHtml(f.code)}</code></td><td>${escapeHtml(f.name)}</td><td>${escapeHtml(f.target_module)}</td><td><span class="badge">${(f.fields || []).length} fields</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind Mode Tabs
    container.querySelectorAll('[data-rmode]').forEach((b) => {
      b.onclick = () => {
        if (state.editorMode === 'visual') {
          const canvas = container.querySelector('#cr-wysiwyg-canvas');
          if (canvas) state.customHtml = canvas.innerHTML;
        } else {
          const codeEl = container.querySelector('#cr-code-editor');
          if (codeEl) state.customHtml = codeEl.value;
        }
        state.editorMode = b.dataset.rmode;
        render();
      };
    });

    // Bind Company Logo Drag & Toggle
    const dragLogo = container.querySelector('#cr-drag-logo');
    if (dragLogo) {
      dragLogo.ondragstart = (e) => {
        e.dataTransfer.setData('application/json', JSON.stringify({ kind: 'company-logo' }));
      };
    }
    const toggleLogoBtn = container.querySelector('#cr-toggle-logo');
    if (toggleLogoBtn) {
      toggleLogoBtn.onclick = () => {
        state.includeLogo = !state.includeLogo;
        state.customHtmlDirty = false;
        render();
      };
    }

    // Bind Preset Report Table
    const repWrap = container.querySelector('#rep-table-wrap');
    if (!state.presetRows.length) {
      repWrap.innerHTML = '<div style="padding:16px;color:var(--text-muted);">Tidak ada data laporan</div>';
    } else {
      const cols = Object.keys(state.presetRows[0]);
      repWrap.innerHTML = `<table class="erp-table"><thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>
        ${state.presetRows.map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(r[c] ?? '-')}</td>`).join('')}</tr>`).join('')}
      </tbody></table>`;
    }

    // Bind Left Schema Explorer
    const schInp = container.querySelector('#cr-schema-search');
    schInp.oninput = (e) => {
      state.schemaSearch = e.target.value;
      render();
      const el = container.querySelector('#cr-schema-search');
      if (el) { el.focus(); el.setSelectionRange(state.schemaSearch.length, state.schemaSearch.length); }
    };

    container.querySelectorAll('.cr-tbl-hdr').forEach((hdr) => {
      hdr.onclick = () => {
        state.expandedTable = state.expandedTable === hdr.dataset.tbl ? '' : hdr.dataset.tbl;
        render();
      };
    });

    container.querySelectorAll('.cr-drag-field').forEach((el) => {
      el.ondragstart = (e) => {
        e.dataTransfer.setData('application/json', JSON.stringify({ kind: 'db-field', tableName: el.dataset.tbl, colName: el.dataset.col }));
      };
    });

    container.querySelectorAll('.cr-quick-add').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        addFieldToReport(btn.dataset.tbl, btn.dataset.col);
        state.customHtmlDirty = false;
        await fetchDesignerPreview();
        render();
      };
    });

    // Bind Visual Mode Controls
    if (state.editorMode === 'visual') {
      const dropzone = container.querySelector('#cr-dropzone');
      dropzone.ondragover = (e) => e.preventDefault();
      dropzone.ondrop = async (e) => {
        e.preventDefault();
        try {
          const data = JSON.parse(e.dataTransfer.getData('application/json') || '{}');
          if (data.kind === 'db-field' && data.tableName && data.colName) {
            addFieldToReport(data.tableName, data.colName);
            state.customHtmlDirty = false;
            await fetchDesignerPreview();
            render();
          } else if (data.kind === 'company-logo') {
            state.includeLogo = true;
            state.customHtmlDirty = false;
            render();
          }
        } catch (_) {}
      };

      const canvas = container.querySelector('#cr-wysiwyg-canvas');
      if (canvas) {
        canvas.oninput = () => {
          state.customHtml = canvas.innerHTML;
          state.customHtmlDirty = true;
        };
        canvas.ondragover = (e) => e.preventDefault();
        canvas.ondrop = (e) => {
          try {
            const data = JSON.parse(e.dataTransfer.getData('application/json') || '{}');
            if (data.kind === 'company-logo') {
              e.preventDefault();
              const imgHtml = `<img src="${escapeHtml(companyLogoUrl)}" alt="Logo Perusahaan" style="max-height:56px;max-width:160px;object-fit:contain;margin:4px;" />`;
              canvas.focus();
              document.execCommand('insertHTML', false, imgHtml);
              state.customHtml = canvas.innerHTML;
              state.customHtmlDirty = true;
            }
          } catch (_) {}
        };
      }

      container.querySelectorAll('.cr-fmt').forEach((btn) => {
        btn.onclick = () => {
          if (canvas) canvas.focus();
          document.execCommand(btn.dataset.cmd, false, null);
          if (canvas) {
            state.customHtml = canvas.innerHTML;
            state.customHtmlDirty = true;
          }
        };
      });

      const insLogoBtn = container.querySelector('#cr-insert-logo-btn');
      if (insLogoBtn) {
        insLogoBtn.onclick = () => {
          if (!canvas) return;
          canvas.focus();
          const imgHtml = `<img src="${escapeHtml(companyLogoUrl)}" alt="Logo Perusahaan" style="max-height:56px;max-width:160px;object-fit:contain;margin:4px;" />`;
          document.execCommand('insertHTML', false, imgHtml);
          state.customHtml = canvas.innerHTML;
          state.customHtmlDirty = true;
        };
      }

      const resetWysiwygBtn = container.querySelector('#cr-reset-wysiwyg');
      if (resetWysiwygBtn) {
        resetWysiwygBtn.onclick = () => {
          state.customHtmlDirty = false;
          state.customHtml = generateReportHtmlFromState();
          render();
          showToast('Kanvas WYSIWYG disinkronkan ulang dari struktur Band', 'info');
        };
      }

      container.querySelectorAll('.cr-col-chip').forEach((chip) => {
        const idx = Number(chip.dataset.fidx);
        chip.onclick = (e) => {
          if (e.target.classList.contains('cr-col-del')) return;
          state.selectedFieldIdx = idx;
          render();
        };
        chip.ondragstart = (e) => {
          e.dataTransfer.setData('application/json', JSON.stringify({ kind: 'reorder-col', fromIdx: idx }));
        };
        chip.ondragover = (e) => e.preventDefault();
        chip.ondrop = (e) => {
          e.preventDefault();
          try {
            const data = JSON.parse(e.dataTransfer.getData('application/json') || '{}');
            if (data.kind === 'reorder-col' && data.fromIdx !== undefined && data.fromIdx !== idx) {
              const [moved] = state.fields.splice(data.fromIdx, 1);
              state.fields.splice(idx, 0, moved);
              state.selectedFieldIdx = idx;
              state.customHtmlDirty = false;
              render();
            }
          } catch (_) {}
        };
      });

      container.querySelectorAll('.cr-col-del').forEach((btn) => {
        btn.onclick = async (e) => {
          e.stopPropagation();
          state.fields.splice(Number(btn.dataset.fidx), 1);
          state.selectedFieldIdx = Math.max(0, state.fields.length - 1);
          state.customHtmlDirty = false;
          await fetchDesignerPreview();
          render();
        };
      });

      container.querySelector('#cr-sigs').oninput = (e) => { state.signaturesText = e.target.value; state.customHtmlDirty = false; };
      container.querySelector('#cr-notes').oninput = (e) => { state.notes = e.target.value; state.customHtmlDirty = false; };

      if (activeField) {
        container.querySelector('#cr-f-label').oninput = (e) => { activeField.label = e.target.value; state.customHtmlDirty = false; };
        container.querySelector('#cr-f-format').onchange = (e) => { activeField.format = e.target.value; state.customHtmlDirty = false; render(); };
        container.querySelector('#cr-f-align').onchange = (e) => { activeField.align = e.target.value; state.customHtmlDirty = false; render(); };
        container.querySelector('#cr-f-sum').onchange = (e) => { activeField.sum = e.target.checked; state.customHtmlDirty = false; };
      }
    } else {
      // Code Mode Controls
      const codeEl = container.querySelector('#cr-code-editor');
      codeEl.oninput = (e) => {
        state.customHtml = e.target.value;
        state.customHtmlDirty = true;
      };
      container.querySelector('#cr-code-reset').onclick = () => {
        state.customHtmlDirty = false;
        state.customHtml = generateReportHtmlFromState();
        render();
      };
      container.querySelector('#cr-code-apply').onclick = () => {
        state.customHtml = codeEl.value;
        state.customHtmlDirty = true;
        state.editorMode = 'visual';
        render();
        showToast('Perubahan kode HTML/CSS diterapkan ke kanvas WYSIWYG', 'success');
      };
    }

    // Bind Properties Inputs
    container.querySelector('#cr-name').oninput = (e) => { state.name = e.target.value; };
    container.querySelector('#cr-code').oninput = (e) => { state.code = e.target.value; };
    container.querySelector('#cr-doctype').oninput = (e) => { state.docType = e.target.value; };
    container.querySelector('#cr-paper').onchange = (e) => { state.paperSize = e.target.value; };
    container.querySelector('#cr-orient').onchange = (e) => { state.orientation = e.target.value; };

    // Designer Actions
    container.querySelector('#cr-new-btn').onclick = async () => {
      state.editingTemplateId = null;
      state.code = 'RPT-' + Date.now().toString().slice(-4);
      state.name = 'Laporan Custom Baru';
      state.fields = [];
      state.previewRows = [];
      state.customHtmlDirty = false;
      state.customHtml = '';
      render();
    };

    container.querySelector('#cr-preview-btn').onclick = () => {
      if (state.customHtmlDirty && state.customHtml.trim()) {
        openCustomHtmlPrintWindow(state.customHtml);
        return;
      }
      if (!state.fields.length) return showToast('Tambahkan minimal 1 field kolom terlebih dahulu', 'error');
      openPrintPreviewModal(buildPrintOptionsFromState());
    };

    container.querySelector('#cr-save-btn').onclick = async () => {
      if (!state.code.trim() || !state.name.trim()) return showToast('Kode dan Nama laporan wajib diisi', 'error');
      if (state.editorMode === 'code') {
        const codeEl = container.querySelector('#cr-code-editor');
        if (codeEl) state.customHtml = codeEl.value;
      } else {
        const canvas = container.querySelector('#cr-wysiwyg-canvas');
        if (canvas && state.customHtmlDirty) state.customHtml = canvas.innerHTML;
      }
      const layoutPayload = {
        tableName: state.tableName,
        docType: state.docType,
        includeLogo: state.includeLogo,
        fields: state.fields,
        signaturesText: state.signaturesText,
        notes: state.notes,
        customHtml: state.customHtmlDirty ? state.customHtml : ''
      };
      try {
        if (state.editingTemplateId) {
          await apiRequest(`/api/v1/dynamic/report-templates/${encodeURIComponent(state.editingTemplateId)}`, {
            method: 'PUT',
            body: { name: state.name, paper_size: state.paperSize, orientation: state.orientation, layout_json: layoutPayload }
          });
          showToast('Template KaryaOne Report diperbarui', 'success');
        } else {
          await apiRequest('/api/v1/dynamic/report-templates', {
            method: 'POST',
            body: { code: state.code, name: state.name, module_name: state.tableName, paper_size: state.paperSize, orientation: state.orientation, layout_json: layoutPayload }
          });
          showToast('Template KaryaOne Report disimpan', 'success');
        }
        renderReportsDesignerPage(container);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };

    // Saved Templates Table Actions
    container.querySelectorAll('.btn-edit-tpl').forEach((btn) => {
      btn.onclick = async () => {
        const t = templates[Number(btn.dataset.idx)];
        if (!t) return;
        let layout = {};
        try { layout = typeof t.layout_json === 'string' ? JSON.parse(t.layout_json) : (t.layout_json || {}); } catch (_) {}
        state.editingTemplateId = t.id;
        state.code = t.code;
        state.name = t.name;
        state.paperSize = t.paper_size || 'A4';
        state.orientation = t.orientation || 'Portrait';
        state.docType = layout.docType || t.code;
        state.includeLogo = layout.includeLogo !== false;
        state.signaturesText = layout.signaturesText || 'Dibuat Oleh, Disetujui Oleh';
        state.notes = layout.notes || '';
        if (layout.tableName && Array.isArray(layout.fields) && layout.fields.length) {
          state.tableName = layout.tableName;
          state.fields = layout.fields;
        } else {
          const matchTbl = dbTables.find((tb) => tb.table_name === t.module_name || tb.table_name.includes(t.module_name)) || defaultTable;
          state.tableName = matchTbl.table_name;
          state.fields = matchTbl.columns.slice(0, 5).map((c) => ({ name: c.name, label: c.name.toUpperCase(), align: 'left', format: 'text', sum: false }));
        }
        state.expandedTable = state.tableName;
        state.selectedFieldIdx = 0;
        await fetchDesignerPreview();
        if (layout.customHtml) {
          state.customHtml = layout.customHtml;
          state.customHtmlDirty = true;
        } else {
          state.customHtmlDirty = false;
          state.customHtml = generateReportHtmlFromState();
        }
        render();
        container.scrollIntoView({ behavior: 'smooth' });
      };
    });

    container.querySelectorAll('.btn-preview-tpl').forEach((btn) => {
      btn.onclick = async () => {
        const t = templates[Number(btn.dataset.idx)];
        if (!t) return;
        let layout = {};
        try { layout = typeof t.layout_json === 'string' ? JSON.parse(t.layout_json) : (t.layout_json || {}); } catch (_) {}
        if (layout.customHtml) {
          state.name = t.name;
          state.paperSize = t.paper_size || 'A4';
          state.orientation = t.orientation || 'Portrait';
          openCustomHtmlPrintWindow(layout.customHtml);
          return;
        }
        if (layout.tableName && Array.isArray(layout.fields) && layout.fields.length) {
          state.tableName = layout.tableName;
          state.fields = layout.fields;
          state.name = t.name;
          state.code = t.code;
          state.orientation = t.orientation || 'Portrait';
          await fetchDesignerPreview();
          openPrintPreviewModal(buildPrintOptionsFromState());
        } else {
          openPrintPreviewModal({
            title: t.name,
            docType: `TEMPLATE: ${t.code}`,
            docNumber: t.code,
            docDate: new Date().toISOString().slice(0, 10),
            status: `v${t.version || 1}`,
            orientation: String(t.orientation || 'portrait').toLowerCase() === 'landscape' ? 'landscape' : 'portrait',
            columns: [{ key: '__no', label: 'No', align: 'center', width: '40px' }, { key: 'field', label: 'Elemen Template' }, { key: 'sample', label: 'Keterangan' }],
            rows: [
              { field: 'Kop Surat Perusahaan', sample: 'Otomatis dari Company Settings' },
              { field: 'Tabel Data', sample: `Modul ${t.module_name}` },
              { field: 'Tanda Tangan', sample: 'Dibuat Oleh, Disetujui Oleh' }
            ],
            signatures: [{ role: 'Dibuat Oleh' }, { role: 'Disetujui Oleh' }]
          });
        }
      };
    });

    // Preset Report Controls
    container.querySelector('#rep-key').onchange = async (e) => {
      state.selectedReport = e.target.value;
      await fetchPresetReport();
      render();
    };
    container.querySelector('#btn-print-rep').onclick = () => {
      const label = container.querySelector('#rep-key').selectedOptions[0]?.textContent || state.selectedReport;
      const cols = state.presetRows.length
        ? [{ key: '__no', label: 'No', align: 'center', width: '40px' }, ...Object.keys(state.presetRows[0]).map((k) => ({ key: k, label: k.replace(/_/g, ' ').toUpperCase() }))]
        : [{ key: 'info', label: 'Informasi' }];
      openPrintPreviewModal({
        title: label,
        docType: 'LAPORAN TERINTEGRASI',
        docNumber: state.selectedReport.toUpperCase(),
        docDate: new Date().toISOString().slice(0, 10),
        orientation: cols.length > 5 ? 'landscape' : 'portrait',
        columns: cols,
        rows: state.presetRows.length ? state.presetRows : [{ info: 'Tidak ada data untuk laporan ini' }],
        signatures: [{ role: 'Disiapkan Oleh' }, { role: 'Diketahui Oleh' }]
      });
    };

    container.querySelector('#btn-add-cf').onclick = async () => {
      const fieldName = await openPromptModal({ title: 'Tambah Custom Field', label: 'Field Name (huruf kecil & underscore)', placeholder: 'misal: total_estimasi' });
      if (!fieldName) return;
      const fieldLabel = await openPromptModal({ title: 'Label Field', label: 'Label Tampilan', defaultValue: fieldName });
      if (!fieldLabel) return;
      const fieldType = await openPromptModal({ title: 'Tipe Field', label: 'Tipe (text / number / date / calculated)', defaultValue: 'text' }) || 'text';
      let formulaExpr = null;
      if (fieldType.trim().toLowerCase() === 'calculated') {
        formulaExpr = await openPromptModal({ title: 'Formula Calculated Field', label: 'Ekspresi Formula (mis: qty * unit_price)', defaultValue: 'qty * unit_price' });
      }
      try {
        await apiRequest('/api/v1/dynamic/forms/surat_jalan/fields', {
          method: 'POST',
          body: { field_name: fieldName, field_label: fieldLabel, field_type: fieldType.trim().toLowerCase(), formula_expr: formulaExpr }
        });
        showToast('Custom field & snapshot versi disimpan', 'success');
        renderReportsDesignerPage(container);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  render();
}
