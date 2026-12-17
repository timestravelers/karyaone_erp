import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { openPrintPreviewModal } from '../components/printPreviewModal.js';
import { escapeHtml } from '../utils.js';

export async function renderAuditLogsPage(container) {
  const res = await apiRequest('/api/v1/audit-logs?limit=200');
  const rows = res.data || [];

  container.innerHTML = `<div class="card"><div id="audit-dt-root"></div></div>`;
  renderInlineDataTable(container.querySelector('#audit-dt-root'), {
    title: 'Log Activity & Audit Trail (Siapa Membuat, Approve, dan Melakukan Aksi)',
    model: 'audit_logs',
    extraButtons: [
      {
        label: 'Print / PDF Log Activity',
        icon: 'print',
        onClick: () => openPrintPreviewModal({
          title: 'Laporan Log Activity & Audit Trail',
          docType: 'SYSTEM AUDIT TRAIL REPORT',
          docNumber: 'AUDIT-' + new Date().toISOString().slice(0, 10),
          docDate: new Date().toISOString().slice(0, 10),
          orientation: 'landscape',
          columns: [
            { key: '__no', label: 'No', align: 'center', width: '40px' },
            { key: 'created_at', label: 'Waktu', width: '140px' },
            { key: 'actor_name', label: 'Pelaku (Nama)', width: '140px' },
            { key: 'username', label: 'Username', width: '100px' },
            { key: 'action', label: 'Aksi', width: '110px' },
            { key: 'entity_type', label: 'Modul / Tabel', width: '130px' },
            { key: 'new_values', label: 'Detail Perubahan' }
          ],
          rows,
          signatures: [{ role: 'IT / System Admin' }, { role: 'Internal Audit' }]
        })
      }
    ],
    columns: [
      { key: 'created_at', label: 'Waktu', editable: false },
      { key: 'actor_name', label: 'Nama Pelaku', editable: false, render: (v, r) => `<strong>${escapeHtml(v || r.username || 'System')}</strong>` },
      { key: 'username', label: 'Username', editable: false },
      { key: 'action', label: 'Aksi', editable: false, render: (v) => `<span class="badge ${v === 'APPROVE' ? 'badge-success' : (v === 'DELETE' || v === 'ARCHIVE' ? 'badge-danger' : 'badge-info')}">${escapeHtml(v)}</span>` },
      { key: 'entity_type', label: 'Modul / Entitas', editable: false },
      { key: 'new_values', label: 'Detail / Keterangan', editable: false, render: (v) => `<span style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(String(v || '-').slice(0, 110))}</span>` }
    ],
    rows,
    searchPlaceholder: 'Cari pelaku, aksi, atau modul...'
  });
}
