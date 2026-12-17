import { showToast } from './toast.js';
import { openFormChatterModal } from './formChatterModal.js';
import { openPrintPreviewModal } from './printPreviewModal.js';
import { escapeHtml, openConfirmModal, openPromptModal, renderAutocompleteField, initAutocompletes, iconHtml } from '../utils.js';

/**
 * Odoo-style Multi-View Data Engine:
 * - Views: List (inline double-click edit + flexible per-column filters), Kanban, Calendar, Pivot, Graph
 * - Group By, Saved Filters, Multi-Select Bulk Export/Archive, Form View + Chatter Modal
 */
export function renderInlineDataTable(container, {
  title = '',
  model = '',
  columns = [],
  formColumns = null,
  rows = [],
  searchPlaceholder = 'Search...',
  extraButtons = [],
  onCreateRow = null,
  onCreateClick = null,
  onSaveRow = null,
  onDeleteRow = null,
  onRefresh = null,
  customActions = []
}) {
  let viewMode = 'list';
  let search = '';
  let colFilters = {};
  let groupBy = '';
  let sortCol = null;
  let sortDir = 'asc';
  let page = 1;
  let pageSize = 20;
  let editingId = null;
  let addingNew = false;
  let selectedIds = new Set();
  let calMonth = new Date().toISOString().slice(0, 7);

  const filterStoreKey = `erp_saved_filters_${(model || title || 'default').replace(/\W+/g, '_')}`;
  const getSavedFilters = () => {
    try { return JSON.parse(localStorage.getItem(filterStoreKey) || '[]'); }
    catch (_) { return []; }
  };

  function getFilteredRows() {
    let filtered = rows;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((r) =>
        columns.some((c) => String(r[c.key] !== undefined && r[c.key] !== null ? r[c.key] : '').toLowerCase().includes(q))
      );
    }
    for (const [fk, fv] of Object.entries(colFilters)) {
      if (fv && String(fv).trim()) {
        const term = String(fv).trim().toLowerCase();
        filtered = filtered.filter((r) => String(r[fk] !== undefined && r[fk] !== null ? r[fk] : '').toLowerCase().includes(term));
      }
    }
    if (sortCol) {
      filtered = [...filtered].sort((a, b) => {
        const va = a[sortCol] !== undefined && a[sortCol] !== null ? a[sortCol] : '';
        const vb = b[sortCol] !== undefined && b[sortCol] !== null ? b[sortCol] : '';
        const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true });
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return filtered;
  }

  function exportCsv(dataRows) {
    const headers = columns.map((c) => `"${String(c.label).replace(/"/g, '""')}"`).join(',');
    const lines = dataRows.map((r) =>
      columns.map((c) => `"${String(r[c.key] !== undefined && r[c.key] !== null ? r[c.key] : '').replace(/"/g, '""')}"`).join(',')
    );
    const blob = new Blob([headers + '\n' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'export').toLowerCase().replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function render(focusKey = null) {
    const filtered = getFilteredRows();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (page > totalPages) page = totalPages;
    const start = (page - 1) * pageSize;
    const slice = filtered.slice(start, start + pageSize);
    const hasFilters = search.trim() || Object.values(colFilters).some((v) => v && v.trim()) || groupBy;
    const savedFilters = getSavedFilters();

    const defaultGroupKey = groupBy || (columns.find((c) => ['status', 'state', 'stage', 'category', 'type', 'department'].includes(c.key)) || columns[0] || {}).key;
    const dateCol = (columns.find((c) => c.type === 'date' || /date|created_at|deadline/i.test(c.key)) || {}).key || 'created_at';
    const numCols = columns.filter((c) => ['number', 'decimal', 'currency'].includes(c.type) || /amount|total|price|qty|quantity|stock|cost|budget/i.test(c.key));
    const catCols = columns.filter((c) => !numCols.includes(c));

    container.innerHTML = `
      <div class="toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${title ? `<h3 style="margin:0;font-size:16px;">${escapeHtml(title)}</h3>` : ''}
          ${(onCreateRow || onCreateClick) ? `<button class="btn btn-primary btn-sm dt-add-btn">+ Create</button>` : ''}
          ${extraButtons.map((b, idx) => `<button class="btn btn-sm dt-extra" data-idx="${idx}">${b.icon ? iconHtml(b.icon, 13) : ''}${escapeHtml(b.label)}</button>`).join('')}
          ${selectedIds.size ? `
            <button class="btn btn-sm dt-bulk-export">${iconHtml('download', 13)} Export (${selectedIds.size})</button>
            ${onDeleteRow ? `<button class="btn btn-sm btn-danger dt-bulk-del">${iconHtml('trash', 13)} Archive (${selectedIds.size})</button>` : ''}
          ` : ''}
          ${hasFilters ? `<button class="btn btn-sm dt-clear-filters">${iconHtml('cancel', 12)} Clear</button>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <input type="text" class="dt-search" placeholder="${escapeHtml(searchPlaceholder)}" value="${escapeHtml(search)}" style="padding:5px 10px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);font-size:12.5px;min-width:190px;" />
          <select class="dt-groupby" title="Group By" style="padding:5px 8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);font-size:12px;">
            <option value="">Group By...</option>
            ${columns.map((c) => `<option value="${escapeHtml(c.key)}" ${groupBy === c.key ? 'selected' : ''}>Group: ${escapeHtml(c.label)}</option>`).join('')}
          </select>
          <select class="dt-saved-filter" title="Saved Filters" style="padding:5px 8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);font-size:12px;">
            <option value="">Favorites (${savedFilters.length})</option>
            <option value="__save__">+ Save Current Filter</option>
            ${savedFilters.map((sf, i) => `<option value="${i}">${escapeHtml(sf.name)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-sm dt-print-all" title="Print / PDF Data Tabel">${iconHtml('print', 13)} Print</button>
          <div class="btn-group" style="display:inline-flex;border:1px solid var(--border-color);border-radius:6px;overflow:hidden;">
            <button class="btn btn-sm dt-view-btn ${viewMode === 'list' ? 'btn-primary' : ''}" data-view="list" title="List View">${iconHtml('list', 14)}</button>
            <button class="btn btn-sm dt-view-btn ${viewMode === 'kanban' ? 'btn-primary' : ''}" data-view="kanban" title="Kanban View">${iconHtml('kanban', 14)}</button>
            <button class="btn btn-sm dt-view-btn ${viewMode === 'calendar' ? 'btn-primary' : ''}" data-view="calendar" title="Calendar View">${iconHtml('calendar', 14)}</button>
            <button class="btn btn-sm dt-view-btn ${viewMode === 'pivot' ? 'btn-primary' : ''}" data-view="pivot" title="Pivot View">${iconHtml('pivot', 14)}</button>
            <button class="btn btn-sm dt-view-btn ${viewMode === 'graph' ? 'btn-primary' : ''}" data-view="graph" title="Graph View">${iconHtml('graph', 14)}</button>
          </div>
          <span style="font-size:12px;color:var(--text-secondary);">${total ? start + 1 : 0}-${Math.min(start + pageSize, total)} / ${total}</span>
          <button class="btn btn-sm dt-prev" ${page <= 1 ? 'disabled' : ''} title="Prev">${iconHtml('prev', 13)}</button>
          <button class="btn btn-sm dt-next" ${page >= totalPages ? 'disabled' : ''} title="Next">${iconHtml('next', 13)}</button>
        </div>
      </div>

      <div class="dt-view-body"></div>

      <div class="dt-footer">
        <span style="display:inline-flex;align-items:center;gap:5px;">${iconHtml('info', 13)} Tip: <strong>Double-click</strong> baris untuk edit cepat inline (Enter = Simpan, Esc = Batal) • Klik ${iconHtml('form', 13)} untuk Form View &amp; Chatter</span>
        <select class="dt-pagesize" style="padding:3px 6px;border-radius:4px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);font-size:12px;">
          ${[10, 20, 50, 100].map((n) => `<option value="${n}" ${pageSize === n ? 'selected' : ''}>${n} / hal</option>`).join('')}
        </select>
      </div>
    `;

    const viewBody = container.querySelector('.dt-view-body');
    if (viewMode === 'list') renderListView(viewBody, slice);
    else if (viewMode === 'kanban') renderKanbanView(viewBody, filtered, defaultGroupKey);
    else if (viewMode === 'calendar') renderCalendarView(viewBody, filtered, dateCol);
    else if (viewMode === 'pivot') renderPivotView(viewBody, filtered, catCols, numCols);
    else if (viewMode === 'graph') renderGraphView(viewBody, filtered, catCols, numCols);

    if (focusKey === '__search__') {
      const el = container.querySelector('.dt-search');
      if (el) { el.focus(); el.setSelectionRange(search.length, search.length); }
    } else if (focusKey) {
      const el = container.querySelector(`.col-filter-input[data-fkey="${focusKey}"]`);
      if (el) { el.focus(); if (el.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); }
    }

    const printAllBtn = container.querySelector('.dt-print-all');
    if (printAllBtn) {
      printAllBtn.onclick = () => {
        if (!filtered.length) return showToast('Tidak ada data untuk dicetak', 'info');
        const stripHtml = (s) => {
          const d = document.createElement('div');
          d.innerHTML = String(s === undefined || s === null ? '' : s);
          return (d.textContent || d.innerText || '').trim() || '-';
        };
        const printCols = [{ key: '__no', label: 'No', align: 'center', width: '40px' }, ...columns.map((c) => ({ key: c.key, label: c.label }))];
        const printRows = filtered.map((r) => {
          const obj = {};
          columns.forEach((c) => {
            obj[c.key] = c.render ? stripHtml(c.render(r[c.key], r)) : (r[c.key] !== undefined && r[c.key] !== null && r[c.key] !== '' ? String(r[c.key]) : '-');
          });
          return obj;
        });
        openPrintPreviewModal({
          title: title || 'Laporan Data Tabel',
          docType: (title || 'DATA TABEL').toUpperCase(),
          docNumber: `RPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
          docDate: new Date().toISOString().slice(0, 10),
          status: `${filtered.length} Baris`,
          metaPairs: [
            { label: 'Judul Laporan', value: title || 'Data Tabel' },
            { label: 'Jumlah Data', value: `${filtered.length} baris` },
            { label: 'Filter Pencarian', value: search || '-' },
            { label: 'Tanggal Cetak', value: new Date().toISOString().slice(0, 10) }
          ],
          columns: printCols,
          rows: printRows,
          signatures: [
            { role: 'Dibuat Oleh' },
            { role: 'Diperiksa Oleh' }
          ]
        });
      };
    }
    container.querySelector('.dt-search').oninput = (e) => { search = e.target.value; page = 1; render('__search__'); };
    container.querySelector('.dt-pagesize').onchange = (e) => { pageSize = Number(e.target.value); page = 1; render(); };
    container.querySelector('.dt-prev').onclick = () => { if (page > 1) { page--; render(); } };
    container.querySelector('.dt-next').onclick = () => { if (page < totalPages) { page++; render(); } };
    container.querySelector('.dt-groupby').onchange = (e) => { groupBy = e.target.value; render(); };

    container.querySelectorAll('.dt-view-btn').forEach((b) => {
      b.onclick = () => { viewMode = b.dataset.view; render(); };
    });

    container.querySelector('.dt-saved-filter').onchange = async (e) => {
      const val = e.target.value;
      if (val === '__save__') {
        const name = await openPromptModal({ title: 'Simpan Filter', label: 'Nama Filter', placeholder: 'Misal: PO Pending > 10jt' });
        if (name) {
          const list = getSavedFilters();
          list.push({ name, search, colFilters, groupBy });
          localStorage.setItem(filterStoreKey, JSON.stringify(list));
          showToast('Filter disimpan', 'success');
        }
        render();
      } else if (val !== '') {
        const sf = savedFilters[Number(val)];
        if (sf) {
          search = sf.search || '';
          colFilters = Object.assign({}, sf.colFilters || {});
          groupBy = sf.groupBy || '';
          page = 1;
          render();
        }
      }
    };

    if (hasFilters) {
      container.querySelector('.dt-clear-filters').onclick = () => { search = ''; colFilters = {}; groupBy = ''; page = 1; render(); };
    }

    container.querySelectorAll('.dt-extra').forEach((btn) => {
      btn.onclick = () => extraButtons[Number(btn.dataset.idx)].onClick();
    });

    if (selectedIds.size) {
      container.querySelector('.dt-bulk-export').onclick = () => {
        exportCsv(rows.filter((r) => selectedIds.has(String(r.id))));
      };
      const bulkDel = container.querySelector('.dt-bulk-del');
      if (bulkDel) {
        bulkDel.onclick = async () => {
          const ok = await openConfirmModal({
            title: 'Arsipkan Data Terpilih',
            message: `Yakin ingin mengarsipkan ${selectedIds.size} baris data terpilih?`,
            confirmLabel: 'Arsipkan',
            danger: true
          });
          if (!ok) return;
          try {
            for (const id of Array.from(selectedIds)) {
              const orig = rows.find((r) => String(r.id) === String(id));
              if (orig) await onDeleteRow(orig);
            }
            selectedIds.clear();
            showToast('Data terpilih diarsipkan', 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        };
      }
    }

    if (onCreateClick) {
      container.querySelector('.dt-add-btn').onclick = () => onCreateClick();
    } else if (onCreateRow) {
      container.querySelector('.dt-add-btn').onclick = () => { viewMode = 'list'; addingNew = true; editingId = null; render(); };
    }
  }

  function renderListView(target, slice) {
    const groupCol = groupBy ? columns.find((c) => c.key === groupBy) : null;
    const groups = groupBy ? slice.reduce((acc, r) => {
      let rawK = r[groupBy];
      let k = rawK || '(Kosong)';
      if (rawK && groupCol && Array.isArray(groupCol.options)) {
        const hit = groupCol.options.find((o) => typeof o === 'object' && String(o.value) === String(rawK));
        if (hit && hit.label) k = hit.label;
      }
      if (!acc[k]) acc[k] = [];
      acc[k].push(r);
      return acc;
    }, {}) : { '': slice };

    target.innerHTML = `
      <div class="table-wrap">
        <table class="erp-table">
          <thead>
            <tr>
              <th style="width:28px;"><input type="checkbox" class="dt-sel-all" /></th>
              ${columns.map((c) => `<th data-sort="${escapeHtml(c.key)}">${escapeHtml(c.label)} ${sortCol === c.key ? (sortDir === 'asc' ? 'ASC' : 'DESC') : ''}</th>`).join('')}
              <th>Aksi</th>
            </tr>
            <tr class="filter-row">
              <th></th>
              ${columns.map((c) => {
                const fv = colFilters[c.key] || '';
                if ((c.type === 'select' || c.type === 'autocomplete' || c.type === 'relation') && Array.isArray(c.options)) {
                  return `<th><select class="col-filter-input" data-fkey="${escapeHtml(c.key)}">
                    <option value="">All</option>
                    ${c.options.filter((o) => (typeof o === 'object' ? String(o.value) !== '' : String(o) !== '')).map((o) => {
                      const ov = typeof o === 'object' ? String(o.value) : String(o);
                      const ol = typeof o === 'object' ? String(o.label || o.value) : String(o);
                      return `<option value="${escapeHtml(ov)}" ${String(fv) === ov ? 'selected' : ''}>${escapeHtml(ol)}</option>`;
                    }).join('')}
                  </select></th>`;
                }
                return `<th><input type="text" class="col-filter-input" data-fkey="${escapeHtml(c.key)}" placeholder="Filter..." value="${escapeHtml(fv)}" /></th>`;
              }).join('')}
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${addingNew ? `
              <tr class="dt-new-row editing-row">
                <td></td>
                ${columns.map((c) => `<td>${renderInputCell(c, c.defaultValue !== undefined ? c.defaultValue : '', true)}</td>`).join('')}
                <td>
                  <button class="btn btn-success btn-sm dt-save-new" title="Simpan">${iconHtml('save', 14)}</button>
                  <button class="btn btn-sm dt-cancel-new" title="Batal">${iconHtml('cancel', 14)}</button>
                </td>
              </tr>
            ` : ''}
            ${slice.length ? Object.entries(groups).map(([gName, gRows]) => `
              ${groupBy ? `<tr><td colspan="${columns.length + 2}" style="background:var(--bg-muted);font-weight:700;">${escapeHtml(gName)} (${gRows.length})</td></tr>` : ''}
              ${gRows.map((r) => {
                const rid = String(r.id || '');
                const isEdit = editingId && String(editingId) === rid;
                return `
                  <tr data-row-id="${escapeHtml(rid)}" class="${isEdit ? 'editing-row' : ''}" title="${onSaveRow ? 'Double-click untuk edit inline' : ''}">
                    <td><input type="checkbox" class="dt-sel-row" data-id="${escapeHtml(rid)}" ${selectedIds.has(rid) ? 'checked' : ''} /></td>
                    ${columns.map((c) => {
                      if (isEdit && c.editable !== false) return `<td>${renderInputCell(c, r[c.key] !== undefined && r[c.key] !== null ? r[c.key] : '')}</td>`;
                      const rawCell = r[c.key];
                      let val;
                      if (c.render) {
                        val = c.render(rawCell, r);
                      } else if (Array.isArray(c.options) && rawCell !== undefined && rawCell !== null && rawCell !== '') {
                        const hit = c.options.find((o) => typeof o === 'object' && String(o.value) === String(rawCell));
                        val = escapeHtml(hit ? hit.label : rawCell);
                      } else {
                        val = escapeHtml(rawCell !== undefined && rawCell !== null && rawCell !== '' ? rawCell : '-');
                      }
                      return `<td>${val}</td>`;
                    }).join('')}
                    <td style="white-space:nowrap;">
                      ${isEdit ? `
                        <button class="btn btn-success btn-sm dt-save-row" title="Save (Enter)">${iconHtml('save', 14)}</button>
                        <button class="btn btn-sm dt-cancel-row" title="Cancel (Esc)">${iconHtml('cancel', 14)}</button>
                      ` : `
                        <button class="btn btn-sm dt-open-form" title="Form View &amp; Chatter">${iconHtml('form', 14)}</button>
                        ${onSaveRow ? `<button class="btn btn-sm dt-edit-row" title="Edit Inline">${iconHtml('edit', 14)}</button>` : ''}
                        ${customActions.map((ca, idx) => (ca.visible && !ca.visible(orig)) ? '' : `<button class="btn btn-sm ${ca.className || ''} dt-custom" data-cidx="${idx}" title="${escapeHtml(ca.title || ca.label)}">${ca.icon ? iconHtml(ca.icon, 13) : ''}${escapeHtml(ca.label)}</button>`).join('')}
                        ${onDeleteRow ? `<button class="btn btn-sm dt-del-row" title="Archive">${iconHtml('trash', 14)}</button>` : ''}
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            `).join('') : `<tr><td colspan="${columns.length + 2}" style="text-align:center;padding:18px;color:var(--text-muted);">Tidak ada data</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    initAutocompletes(target);
    target.querySelector('.dt-sel-all').onchange = (e) => {
      if (e.target.checked) slice.forEach((r) => { if (r.id) selectedIds.add(String(r.id)); });
      else selectedIds.clear();
      render();
    };
    target.querySelectorAll('.dt-sel-row').forEach((cb) => {
      cb.onchange = () => {
        if (cb.checked) selectedIds.add(cb.dataset.id);
        else selectedIds.delete(cb.dataset.id);
        render();
      };
    });

    target.querySelectorAll('.col-filter-input').forEach((inp) => {
      const evName = inp.tagName === 'SELECT' ? 'change' : 'input';
      inp.addEventListener(evName, (e) => { colFilters[inp.dataset.fkey] = e.target.value; page = 1; render(inp.dataset.fkey); });
    });

    target.querySelectorAll('th[data-sort]').forEach((th) => {
      th.onclick = () => {
        const col = th.dataset.sort;
        if (sortCol === col) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        else { sortCol = col; sortDir = 'asc'; }
        render();
      };
    });

    if (onCreateRow && addingNew) {
      target.querySelector('.dt-cancel-new').onclick = () => { addingNew = false; render(); };
      target.querySelector('.dt-save-new').onclick = async () => {
        const payload = collectRowValues(target.querySelector('.dt-new-row'), columns);
        try { await onCreateRow(payload); addingNew = false; showToast('Data ditambahkan', 'success'); }
        catch (err) { showToast(err.message, 'error'); }
      };
    }

    async function saveEditingRow(tr) {
      const id = tr.dataset.rowId;
      const orig = rows.find((x) => String(x.id) === String(id));
      const payload = collectRowValues(tr, columns.filter((c) => c.editable !== false));
      try { await onSaveRow(orig, payload); editingId = null; showToast('Tersimpan', 'success'); }
      catch (err) { showToast(err.message, 'error'); }
    }

    if (onSaveRow) {
      target.querySelectorAll('tbody tr[data-row-id]').forEach((tr) => {
        if (!tr.dataset.rowId) return;
        tr.addEventListener('dblclick', (e) => {
          if (e.target.closest('button, input, select')) return;
          editingId = tr.dataset.rowId; addingNew = false; render();
        });
      });
      target.querySelectorAll('.dt-edit-row').forEach((btn) => {
        btn.onclick = () => { editingId = btn.closest('tr').dataset.rowId; addingNew = false; render(); };
      });
      target.querySelectorAll('.dt-cancel-row').forEach((btn) => {
        btn.onclick = () => { editingId = null; render(); };
      });
      target.querySelectorAll('.dt-save-row').forEach((btn) => {
        btn.onclick = () => saveEditingRow(btn.closest('tr'));
      });
      target.querySelectorAll('tr.editing-row .inline-input').forEach((inp) => {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            const tr = inp.closest('tr');
            if (tr.classList.contains('dt-new-row')) target.querySelector('.dt-save-new').click();
            else saveEditingRow(tr);
          } else if (e.key === 'Escape') { editingId = null; addingNew = false; render(); }
        });
      });
    }

    target.querySelectorAll('.dt-open-form').forEach((btn) => {
      btn.onclick = () => {
        const orig = rows.find((x) => String(x.id) === String(btn.closest('tr').dataset.rowId));
        openFormChatterModal({ title: title || 'Record', model: model || title || 'record', row: orig, columns: formColumns || columns, onSaveRow, onWorkflowUpdated: onRefresh || (() => render()) });
      };
    });

    target.querySelectorAll('.dt-del-row').forEach((btn) => {
      btn.onclick = async () => {
        const orig = rows.find((x) => String(x.id) === String(btn.closest('tr').dataset.rowId));
        const ok = await openConfirmModal({
          title: 'Konfirmasi Arsip',
          message: 'Yakin ingin mengarsipkan data ini?',
          confirmLabel: 'Arsipkan',
          danger: true
        });
        if (!ok) return;
        try { await onDeleteRow(orig); showToast('Data diarsipkan', 'success'); }
        catch (err) { showToast(err.message, 'error'); }
      };
    });

    target.querySelectorAll('.dt-custom').forEach((btn) => {
      btn.onclick = () => {
        const orig = rows.find((x) => String(x.id) === String(btn.closest('tr').dataset.rowId));
        customActions[Number(btn.dataset.cidx)].onClick(orig);
      };
    });
  }

  function renderKanbanView(target, filtered, gKey) {
    const groups = {};
    filtered.forEach((r) => {
      const k = String(r[gKey] !== undefined && r[gKey] !== null && r[gKey] !== '' ? r[gKey] : 'Lainnya');
      if (!groups[k]) groups[k] = [];
      groups[k].push(r);
    });
    const keys = Object.keys(groups);
    target.innerHTML = `
      <div style="display:flex;gap:12px;overflow-x:auto;padding-bottom:8px;">
        ${keys.length ? keys.map((k) => `
          <div class="kanban-col" data-gval="${escapeHtml(k)}" style="min-width:250px;flex:1;background:var(--bg-muted);border-radius:10px;padding:10px;border:1px solid var(--border-color);">
            <div style="font-weight:700;font-size:13px;margin-bottom:8px;display:flex;justify-content:space-between;">
              <span>${escapeHtml(k)}</span><span class="badge">${groups[k].length}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${groups[k].slice(0, 30).map((r) => {
                const c0 = columns[0]; const c1 = columns[1]; const c2 = columns[2];
                return `
                  <div class="kanban-card" draggable="${onSaveRow ? 'true' : 'false'}" data-id="${escapeHtml(r.id || '')}" style="background:var(--bg-surface);padding:10px;border-radius:8px;border:1px solid var(--border-color);cursor:pointer;box-shadow:var(--shadow-sm);">
                    <div style="font-weight:700;font-size:13px;">${c0 ? escapeHtml(r[c0.key] || '-') : '-'}</div>
                    ${c1 ? `<div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(c1.label)}: ${escapeHtml(r[c1.key] || '-')}</div>` : ''}
                    ${c2 ? `<div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(c2.label)}: ${escapeHtml(r[c2.key] || '-')}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `).join('') : '<div style="padding:20px;color:var(--text-muted);">Tidak ada data untuk Kanban.</div>'}
      </div>
    `;
    target.querySelectorAll('.kanban-card').forEach((card) => {
      card.onclick = () => {
        const orig = rows.find((x) => String(x.id) === String(card.dataset.id));
        if (orig) openFormChatterModal({ title: title || 'Record', model: model || title || 'record', row: orig, columns: formColumns || columns, onSaveRow });
      };
      card.ondragstart = (e) => e.dataTransfer.setData('text/plain', card.dataset.id);
    });
    if (onSaveRow) {
      target.querySelectorAll('.kanban-col').forEach((col) => {
        col.ondragover = (e) => e.preventDefault();
        col.ondrop = async (e) => {
          e.preventDefault();
          const rid = e.dataTransfer.getData('text/plain');
          const orig = rows.find((x) => String(x.id) === String(rid));
          if (orig && gKey) {
            try {
              await onSaveRow(orig, { [gKey]: col.dataset.gval });
              showToast(`Dipindah ke ${col.dataset.gval}`, 'success');
            } catch (err) {
              showToast(err.message, 'error');
            }
          }
        };
      });
    }
  }

  function renderCalendarView(target, filtered, dCol) {
    const [yr, mo] = calMonth.split('-').map(Number);
    const firstDay = new Date(yr, mo - 1, 1).getDay();
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    target.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
        <input type="month" class="dt-cal-month" value="${escapeHtml(calMonth)}" style="padding:4px 8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);" />
        <span style="font-size:12px;color:var(--text-secondary);">Menampilkan berdasarkan kolom: <strong>${escapeHtml(dCol)}</strong></span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;font-size:12px;">
        ${['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => `<div style="text-align:center;font-weight:700;padding:4px;background:var(--bg-muted);">${d}</div>`).join('')}
        ${cells.map((d) => {
          if (!d) return `<div style="min-height:68px;background:var(--bg-surface-2);border-radius:6px;"></div>`;
          const iso = `${calMonth}-${String(d).padStart(2, '0')}`;
          const items = filtered.filter((r) => String(r[dCol] || '').slice(0, 10) === iso);
          return `
            <div style="min-height:68px;background:var(--bg-surface);border:1px solid var(--border-color);border-radius:6px;padding:4px;">
              <div style="font-weight:700;font-size:11px;color:var(--text-muted);">${d}</div>
              ${items.slice(0, 3).map((r) => `<div class="cal-pill" data-id="${escapeHtml(r.id || '')}" style="background:var(--accent);color:#fff;border-radius:4px;padding:1px 4px;margin-top:2px;font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;">${escapeHtml(r[columns[0].key] || 'Item')}</div>`).join('')}
            </div>
          `;
        }).join('')}
      </div>
    `;
    target.querySelector('.dt-cal-month').onchange = (e) => { calMonth = e.target.value; render(); };
    target.querySelectorAll('.cal-pill').forEach((p) => {
      p.onclick = () => {
        const orig = rows.find((x) => String(x.id) === String(p.dataset.id));
        if (orig) openFormChatterModal({ title: title || 'Record', model: model || title || 'record', row: orig, columns: formColumns || columns, onSaveRow });
      };
    });
  }

  function renderPivotView(target, filtered, catCols, numCols) {
    const rowKey = (catCols[0] || columns[0] || {}).key;
    const colKey = (catCols[1] || catCols[0] || columns[0] || {}).key;
    const measureKey = (numCols[0] || {}).key;

    const matrix = {};
    const colSet = new Set();
    filtered.forEach((r) => {
      const rk = String(r[rowKey] || 'Lainnya');
      const ck = String(r[colKey] || 'Total');
      colSet.add(ck);
      if (!matrix[rk]) matrix[rk] = {};
      matrix[rk][ck] = (matrix[rk][ck] || 0) + (measureKey ? Number(r[measureKey] || 0) : 1);
    });
    const cols = Array.from(colSet).slice(0, 10);
    target.innerHTML = `
      <div style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">Pivot: <strong>${escapeHtml(rowKey)}</strong> × <strong>${escapeHtml(colKey)}</strong> (${escapeHtml(measureKey ? 'Sum ' + measureKey : 'Count')})</div>
      <div class="table-wrap">
        <table class="erp-table">
          <thead><tr><th>${escapeHtml(rowKey)}</th>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}<th>Total</th></tr></thead>
          <tbody>
            ${Object.entries(matrix).map(([rk, map]) => {
              const rowSum = cols.reduce((s, c) => s + (map[c] || 0), 0);
              return `<tr><td><strong>${escapeHtml(rk)}</strong></td>${cols.map((c) => `<td>${(map[c] || 0).toLocaleString()}</td>`).join('')}<td><strong>${rowSum.toLocaleString()}</strong></td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderGraphView(target, filtered, catCols, numCols) {
    const gKey = groupBy || (catCols[0] || columns[0] || {}).key;
    const measureKey = (numCols[0] || {}).key;
    const agg = {};
    filtered.forEach((r) => {
      const k = String(r[gKey] || 'Lainnya');
      agg[k] = (agg[k] || 0) + (measureKey ? Number(r[measureKey] || 0) : 1);
    });
    const entries = Object.entries(agg).slice(0, 12);
    const max = Math.max(1, ...entries.map((e) => e[1]));
    target.innerHTML = `
      <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">Grafik berdasarkan <strong>${escapeHtml(gKey)}</strong> (${escapeHtml(measureKey ? 'Sum ' + measureKey : 'Jumlah Record')})</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${entries.map(([k, v]) => `
          <div style="display:grid;grid-template-columns:180px 1fr 90px;align-items:center;gap:10px;font-size:12.5px;">
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(k)}</span>
            <div style="background:var(--bg-muted);border-radius:6px;height:18px;overflow:hidden;">
              <div style="width:${Math.round((v / max) * 100)}%;height:100%;background:var(--accent);border-radius:6px;"></div>
            </div>
            <strong style="text-align:right;">${v.toLocaleString()}</strong>
          </div>
        `).join('')}
      </div>
    `;
  }

  render();
}

function renderInputCell(col, val, isNew = false) {
  if (isNew && (col.autoNumber || col.editable === false)) {
    return `<input class="inline-input" type="text" data-key="${escapeHtml(col.key)}" value="" placeholder="Otomatis" readonly style="background:var(--bg-muted);color:var(--text-muted);cursor:not-allowed;" />`;
  }
  if ((col.type === 'select' || col.type === 'autocomplete' || col.type === 'relation') && Array.isArray(col.options)) {
    return renderAutocompleteField({
      key: col.key,
      value: val,
      options: col.options,
      placeholder: `Ketik ${col.label}...`,
      inputClass: 'inline-input'
    });
  }
  const type = ['number', 'decimal', 'currency'].includes(col.type) ? 'number' : (col.type === 'date' ? 'date' : 'text');
  return `<input class="inline-input" type="${type}" step="any" data-key="${escapeHtml(col.key)}" value="${escapeHtml(val === null || val === undefined ? '' : val)}" />`;
}

function collectRowValues(tr, cols) {
  const obj = {};
  cols.forEach((c) => {
    const el = tr.querySelector(`[data-key="${c.key}"]`);
    if (el) {
      const v = el.value;
      if (v === '' && (c.type === 'relation' || c.type === 'autocomplete' || c.key.endsWith('_id'))) {
        obj[c.key] = null;
      } else {
        obj[c.key] = v;
      }
    }
  });
  return obj;
}
