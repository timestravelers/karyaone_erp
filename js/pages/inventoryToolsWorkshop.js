import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';
import { openPrintPreviewModal, formatIdr } from '../components/printPreviewModal.js';
import { escapeHtml, iconHtml, renderAutocompleteField, initAutocompletes, isActiveProject } from '../utils.js';
import { launchTransferSuratJalanModal, launchReturnModal } from './deliveryFleetProject.js';


function printBorrowingForm(row) {
  const items = (row.items && row.items.length) ? row.items : [{ asset_code: '-', serial_number: '-', tool_name: 'Alat / Equipment', quantity: 1, condition_before: 'Good', condition_after: '-' }];
  openPrintPreviewModal({
    title: 'Formulir Peminjaman & Pengembalian Alat',
    docType: 'FORMULIR PEMINJAMAN TOOLS / EQUIPMENT',
    docNumber: row.borrowing_number,
    docDate: row.date_borrowed || row.created_at,
    status: row.status || 'Issued',
    metaPairs: [
      { label: 'No. Peminjaman', value: row.borrowing_number },
      { label: 'Nama Peminjam', value: `${row.borrower_name || '-'} (${row.borrower_role || 'Teknisi'})` },
      { label: 'Departemen', value: row.department || 'Operasional / Workshop' },
      { label: 'Proyek / Site', value: `${row.project_name || 'Umum / Workshop'}${row.site_name ? ' / ' + row.site_name : ''}` },
      { label: 'Tgl Pinjam / Target Kembali', value: `${row.date_borrowed || '-'} s/d ${row.expected_return_date || '-'}` },
      { label: 'Tgl Kembali Aktual', value: row.actual_return_date || 'Belum Kembali' },
      { label: 'Approval', value: row.approved_by || 'Menunggu Approval' },
      { label: 'Diserahkan / Diterima Oleh', value: `${row.released_by || '-'} / ${row.received_by || '-'}` }
    ],
    columns: [
      { key: '__no', label: 'No', align: 'center', width: '40px' },
      { key: 'asset_code', label: 'Kode Alat', width: '95px' },
      { key: 'serial_number', label: 'Serial No', width: '105px' },
      { key: 'tool_name', label: 'Nama Tools / Equipment' },
      { key: 'quantity', label: 'Qty', align: 'right', width: '55px' },
      { key: 'condition_before', label: 'Kondisi Awal', width: '95px' },
      { key: 'condition_after', label: 'Kondisi Kembali', width: '105px' }
    ],
    rows: items,
    notes: row.remarks || 'Peminjam bertanggung jawab penuh atas kelengkapan dan kondisi alat selama masa peminjaman.',
    signatures: [
      { role: `Peminjam (${row.borrower_role || 'WI / QC'})`, name: row.borrower_name || '' },
      { role: 'HRD', name: row.hrd_approver || '' },
      { role: 'Direktur Operasional', name: row.ops_director_approver || '' }
    ]
  });
}

function openBorrowingModal({ tools, projects, onCreated }) {
  const existing = document.getElementById('brw-create-modal');
  if (existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.id = 'brw-create-modal';
  overlay.className = 'modal-overlay';

  const availTools = tools.map((t) => ({
    value: t.id,
    label: `${t.asset_code || ''} - ${t.name}`,
    sub: `${t.availability_status || 'Available'} | ${t.condition_status || 'Good'}`
  }));

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(680px,95vw);max-height:90vh;display:flex;flex-direction:column;">
      <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
        <strong style="font-size:15px;">Buat Peminjaman Alat Perorangan (WI / QC / Teknisi)</strong>
        <button type="button" class="btn btn-sm brw-close">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      <form class="brw-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Nama Peminjam</label>
            <input type="text" class="inline-input brw-name" placeholder="Nama lengkap peminjam..." required />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Jabatan / Role</label>
            <select class="inline-input brw-role">
              <option value="WI (Welding Inspector)">WI (Welding Inspector)</option>
              <option value="QC (Quality Control)">QC (Quality Control)</option>
              <option value="Teknisi / Mekanik">Teknisi / Mekanik</option>
              <option value="Site Supervisor">Site Supervisor</option>
              <option value="HSE / Safety">HSE / Safety</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Pilih Tools / Equipment</label>
            ${renderAutocompleteField({ key: 'tool_id', value: tools[0]?.id || '', options: availTools, placeholder: 'Ketik kode atau nama alat...', inputClass: 'inline-input brw-tool' })}
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Proyek (Opsional)</label>
            ${renderAutocompleteField({ key: 'project_id', value: '', options: [{ value: '', label: '-- Umum / Workshop --' }, ...projects.map((p) => ({ value: p.id, label: p.name }))], placeholder: 'Ketik proyek...', inputClass: 'inline-input brw-proj' })}
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Target Tanggal Kembali</label>
            <input type="date" class="inline-input brw-retdate" value="${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}" required />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Penanggung Jawab HRD</label>
            <input type="text" class="inline-input brw-hrd" value="HRD Manager" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Persetujuan Dir. Ops</label>
            <input type="text" class="inline-input brw-ops" value="Direktur Operasional" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Catatan</label>
            <input type="text" class="inline-input brw-rem" placeholder="Keperluan peminjaman..." />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--border-color);padding-top:12px;">
          <button type="button" class="btn btn-sm brw-cancel">Batal</button>
          <button type="submit" class="btn btn-sm btn-primary">${iconHtml('save', 14)} Simpan Peminjaman</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelector('.brw-close').onclick = () => overlay.remove();
  overlay.querySelector('.brw-cancel').onclick = () => overlay.remove();
  overlay.querySelector('.brw-form').onsubmit = async (e) => {
    e.preventDefault();
    const toolId = overlay.querySelector('.brw-tool')?.value;
    if (!toolId) return showToast('Pilih alat terlebih dahulu', 'error');
    try {
      await apiRequest('/api/v1/operations/borrowings', {
        method: 'POST',
        body: {
          borrower_name: overlay.querySelector('.brw-name').value.trim(),
          borrower_role: overlay.querySelector('.brw-role').value,
          project_id: overlay.querySelector('.brw-proj')?.value || null,
          expected_return_date: overlay.querySelector('.brw-retdate').value,
          hrd_approver: overlay.querySelector('.brw-hrd').value,
          ops_director_approver: overlay.querySelector('.brw-ops').value,
          remarks: overlay.querySelector('.brw-rem').value,
          items: [{ tool_id: toolId, quantity: 1 }]
        }
      });
      showToast('Peminjaman alat dicatat', 'success');
      overlay.remove();
      await onCreated();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function openReturnBorrowingModal(rowOrList, onReturned) {
  const isList = Array.isArray(rowOrList);
  const openList = isList ? rowOrList.filter((b) => b.status !== 'Returned') : [rowOrList];
  if (!openList.length) return showToast('Semua peminjaman alat sudah dikembalikan', 'info');

  let activeRow = openList[0];
  const existing = document.getElementById('brw-ret-modal');
  if (existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.id = 'brw-ret-modal';
  overlay.className = 'modal-overlay';

  function renderModal() {
    const items = (activeRow.items && activeRow.items.length)
      ? activeRow.items
      : [{ id: 'single', tool_id: '', asset_code: '-', serial_number: '-', tool_name: 'Alat / Equipment', quantity: 1 }];

    overlay.innerHTML = `
      <div class="modal-card" style="width:min(940px,96vw);max-height:92vh;display:flex;flex-direction:column;">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
          <strong style="font-size:15px;">Form Pengembalian Alat: ${escapeHtml(activeRow.borrowing_number)}</strong>
          <button type="button" class="btn btn-sm bret-close">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <form class="bret-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            ${isList ? `
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Pilih No. Peminjaman</label>
                ${renderAutocompleteField({
                  key: 'bret_pick',
                  value: activeRow.id,
                  options: openList.map((b) => ({ value: b.id, label: `${b.borrowing_number} — ${b.borrower_name}`, sub: b.project_name || 'Umum' })),
                  placeholder: 'Ketik No. Pinjam / peminjam...',
                  inputClass: 'bret-pick-ac'
                })}
              </div>
            ` : `
              <div>
                <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Peminjam</label>
                <input type="text" class="inline-input" value="${escapeHtml(activeRow.borrower_name || '-')}" readonly style="background:var(--bg-muted);" />
              </div>
            `}
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Diterima Oleh *</label>
              <input type="text" class="inline-input bret-recv" value="${escapeHtml(activeRow.received_by || 'Admin Gudang / Workshop')}" required />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Tanggal Kembali Aktual *</label>
              <input type="date" class="inline-input bret-date" value="${new Date().toISOString().slice(0, 10)}" required />
            </div>
          </div>

          <div class="table-wrap">
            <table class="erp-table">
              <thead>
                <tr>
                  <th>Kode / Serial</th>
                  <th>Nama Alat / Equipment</th>
                  <th>Qty</th>
                  <th>Kondisi Kembali</th>
                  <th>Est. Rugi (Rp)</th>
                  <th>Kronologi / Catatan</th>
                </tr>
              </thead>
              <tbody>
                ${items.map((it) => `
                  <tr data-tid="${escapeHtml(it.tool_id || '')}" data-iid="${escapeHtml(it.id || '')}">
                    <td><strong>${escapeHtml(it.asset_code || '-')}</strong><div style="font-size:11px;color:var(--text-muted);">${escapeHtml(it.serial_number || '-')}</div></td>
                    <td>${escapeHtml(it.tool_name || 'Alat')}</td>
                    <td><strong>${Number(it.quantity || 1)}</strong></td>
                    <td>
                      <select class="inline-input bret-cond">
                        <option value="Good">Good (Baik &amp; Siap Pakai)</option>
                        <option value="Repair">Repair (Auto Work Order)</option>
                        <option value="Damaged">Damaged (Berita Acara + WO)</option>
                        <option value="Lost">Lost (Auto Berita Acara)</option>
                      </select>
                    </td>
                    <td><input type="number" min="0" class="inline-input bret-loss" value="0" style="width:110px;" /></td>
                    <td><input type="text" class="inline-input bret-chron" placeholder="Catatan kondisi alat..." /></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--border-color);padding-top:10px;">
            <button type="button" class="btn btn-sm bret-cancel">Batal</button>
            <button type="submit" class="btn btn-sm btn-primary">${iconHtml('check', 14)} Konfirmasi Pengembalian Alat</button>
          </div>
        </form>
      </div>
    `;
    overlay.querySelector('.bret-close').onclick = () => overlay.remove();
    overlay.querySelector('.bret-cancel').onclick = () => overlay.remove();
    initAutocompletes(overlay, (opt, wrap) => {
      const hidden = wrap.querySelector('.ac-value-input');
      if (hidden && hidden.dataset.key === 'bret_pick') {
        activeRow = openList.find((b) => b.id === opt.value) || activeRow;
        renderModal();
      }
    });
    overlay.querySelector('.bret-form').onsubmit = async (e) => {
      e.preventDefault();
      const rowItems = [...overlay.querySelectorAll('tbody tr')].map((tr) => ({
        tool_id: tr.dataset.tid,
        item_id: tr.dataset.iid,
        condition_after: tr.querySelector('.bret-cond').value,
        estimated_loss: Number(tr.querySelector('.bret-loss').value || 0),
        chronology: tr.querySelector('.bret-chron').value
      }));
      try {
        const res = await apiRequest(`/api/v1/operations/borrowings/${activeRow.id}/return`, {
          method: 'POST',
          body: {
            received_by: overlay.querySelector('.bret-recv').value,
            actual_return_date: overlay.querySelector('.bret-date').value,
            items: rowItems
          }
        });
        const ba = res.data?.beritaAcara;
        const woCnt = res.data?.createdWoCount || 0;
        const extraMsg = [ba ? `BA ${ba.ba_number}` : '', woCnt ? `${woCnt} Work Order` : ''].filter(Boolean).join(' & ');
        showToast(extraMsg ? `Alat dikembalikan (${extraMsg} otomatis dibuat)` : 'Alat berhasil dikembalikan', 'success');
        overlay.remove();
        await onReturned(res.data);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  document.body.appendChild(overlay);
  renderModal();
}


function openStockTxModal({ products, warehouses, onCreated }) {
  const existing = document.getElementById('stock-tx-modal');
  if (existing) existing.remove();
  const ov = document.createElement('div');
  ov.id = 'stock-tx-modal';
  ov.className = 'modal-overlay';

  const prodOpts = products.map((p) => ({ value: p.id, label: `${p.code ? p.code + ' - ' : ''}${p.name}`, sub: `Stok min: ${p.min_stock || 0}` }));
  const whOpts = warehouses.map((w) => ({ value: w.id, label: `${w.code ? w.code + ' - ' : ''}${w.name}` }));
  let lines = [{ product_id: products[0]?.id || '', quantity: 1 }];

  function renderModal() {
    ov.innerHTML = `
      <div class="modal-card" style="width:min(860px,95vw);max-height:92vh;display:flex;flex-direction:column;">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
          <strong style="font-size:15px;">Buat Mutasi / Penyesuaian Stok (Multi-Item)</strong>
          <button type="button" class="btn btn-sm stx-close">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <form class="stx-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Tipe Transaksi</label>
              <select class="inline-input stx-type">
                <option value="ADJUSTMENT">ADJUSTMENT (Penyesuaian)</option>
                <option value="TRANSFER">TRANSFER (Antar Gudang)</option>
                <option value="GRN">GRN (Penerimaan)</option>
                <option value="ISSUE">ISSUE (Pengeluaran)</option>
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Gudang Asal</label>
              ${renderAutocompleteField({ key: 'warehouse_id', value: warehouses[0]?.id || '', options: whOpts, placeholder: 'Pilih gudang...', inputClass: 'inline-input stx-wh' })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Gudang Tujuan (Khusus Transfer)</label>
              ${renderAutocompleteField({ key: 'target_warehouse_id', value: warehouses[1]?.id || '', options: [{ value: '', label: '-- Tidak Ada --' }, ...whOpts], placeholder: 'Pilih gudang tujuan...', inputClass: 'inline-input stx-twh' })}
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:13px;">Daftar Produk / Barang</strong>
              <button type="button" class="btn btn-sm stx-add-line">+ Tambah Baris</button>
            </div>
            <table class="erp-table">
              <thead><tr><th style="width:65%;">Produk / Barang</th><th>Qty (+/-)</th><th>Aksi</th></tr></thead>
              <tbody>
                ${lines.map((ln, idx) => `
                  <tr data-lidx="${idx}">
                    <td>${renderAutocompleteField({ key: `prod_${idx}`, value: ln.product_id, options: prodOpts, placeholder: 'Ketik kode / nama produk...', inputClass: 'inline-input stx-prod' })}</td>
                    <td><input type="number" step="any" class="inline-input stx-qty" value="${ln.quantity}" style="width:110px;" /></td>
                    <td>${lines.length > 1 ? `<button type="button" class="btn btn-sm stx-del-line">${iconHtml('trash', 13)}</button>` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--border-color);padding-top:12px;">
            <button type="button" class="btn btn-sm stx-close">Batal</button>
            <button type="submit" class="btn btn-sm btn-primary">${iconHtml('save', 14)} Simpan Mutasi Stok</button>
          </div>
        </form>
      </div>
    `;
    initAutocompletes(ov);
    ov.querySelectorAll('.stx-close').forEach((b) => (b.onclick = () => ov.remove()));
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelector('.stx-add-line').onclick = () => {
      syncLines();
      lines.push({ product_id: '', quantity: 1 });
      renderModal();
    };
    ov.querySelectorAll('.stx-del-line').forEach((b) => {
      b.onclick = () => {
        syncLines();
        lines.splice(Number(b.closest('tr').dataset.lidx), 1);
        renderModal();
      };
    });
    function syncLines() {
      ov.querySelectorAll('tbody tr').forEach((tr) => {
        const idx = Number(tr.dataset.lidx);
        lines[idx] = {
          product_id: tr.querySelector('.stx-prod')?.value || '',
          quantity: Number(tr.querySelector('.stx-qty')?.value || 1)
        };
      });
    }
    ov.querySelector('.stx-form').onsubmit = async (e) => {
      e.preventDefault();
      syncLines();
      const valid = lines.filter((l) => l.product_id && l.quantity !== 0);
      if (!valid.length) return showToast('Pilih minimal 1 produk dan qty tidak nol', 'error');
      const trx_type = ov.querySelector('.stx-type').value;
      const warehouse_id = ov.querySelector('[data-key="warehouse_id"]')?.value;
      const target_warehouse_id = ov.querySelector('[data-key="target_warehouse_id"]')?.value || null;
      try {
        await apiRequest('/api/v1/inventory/transactions', {
          method: 'POST',
          body: { trx_type, warehouse_id, target_warehouse_id, items: valid }
        });
        showToast('Mutasi stok berhasil disimpan', 'success');
        ov.remove();
        if (onCreated) await onCreated();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }
  document.body.appendChild(ov);
  renderModal();
}

function openMaterialIssueModal({ consumables, projects, onCreated }) {
  const existing = document.getElementById('mat-issue-modal');
  if (existing) existing.remove();
  const ov = document.createElement('div');
  ov.id = 'mat-issue-modal';
  ov.className = 'modal-overlay';

  const consOpts = consumables.map((c) => ({ value: c.id, label: `${c.code ? c.code + ' - ' : ''}${c.name}`, sub: `Stok: ${c.stock_qty || 0} | ${formatIdr(c.unit_cost || 0)}`, raw: c }));
  const projOpts = [{ value: '', label: '-- Umum / Non-Proyek --' }, ...projects.map((p) => ({ value: p.id, label: `${p.code ? p.code + ' - ' : ''}${p.name}` }))];
  let lines = [{ consumable_id: consumables[0]?.id || '', quantity: 1, unit_cost: Number(consumables[0]?.unit_cost || 0) }];

  function renderModal() {
    const total = lines.reduce((s, l) => s + Number(l.quantity || 0) * Number(l.unit_cost || 0), 0);
    ov.innerHTML = `
      <div class="modal-card" style="width:min(860px,95vw);max-height:92vh;display:flex;flex-direction:column;">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
          <strong style="font-size:15px;">Buat Material Issue Consumables (Multi-Item)</strong>
          <button type="button" class="btn btn-sm mi-close">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <form class="mi-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Proyek / Site (Opsional)</label>
              ${renderAutocompleteField({ key: 'project_id', value: '', options: projOpts, placeholder: 'Pilih proyek...', inputClass: 'inline-input mi-proj' })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Catatan Pengeluaran</label>
              <input type="text" class="inline-input mi-notes" placeholder="Keperluan material habis pakai..." />
            </div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:13px;">Daftar Consumables</strong>
              <button type="button" class="btn btn-sm mi-add-line">+ Tambah Baris</button>
            </div>
            <table class="erp-table">
              <thead><tr><th style="width:48%;">Consumable</th><th>Qty</th><th>Biaya Satuan</th><th>Subtotal</th><th>Aksi</th></tr></thead>
              <tbody>
                ${lines.map((ln, idx) => `
                  <tr data-lidx="${idx}">
                    <td>${renderAutocompleteField({ key: `cons_${idx}`, value: ln.consumable_id, options: consOpts, placeholder: 'Ketik nama consumable...', inputClass: 'inline-input mi-cons' })}</td>
                    <td><input type="number" min="0.01" step="any" class="inline-input mi-qty" value="${ln.quantity}" style="width:90px;" /></td>
                    <td>${formatIdr(ln.unit_cost)}</td>
                    <td class="mi-sub"><strong>${formatIdr(Number(ln.quantity || 0) * Number(ln.unit_cost || 0))}</strong></td>
                    <td>${lines.length > 1 ? `<button type="button" class="btn btn-sm mi-del-line">${iconHtml('trash', 13)}</button>` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border-color);padding-top:12px;">
            <div>Total Estimasi Biaya: <strong class="mi-total">${formatIdr(total)}</strong></div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-sm mi-close">Batal</button>
              <button type="submit" class="btn btn-sm btn-primary">${iconHtml('save', 14)} Proses Material Issue</button>
            </div>
          </div>
        </form>
      </div>
    `;
    initAutocompletes(ov, {
      onSelect: (opt, wrap) => {
        const tr = wrap.closest('tr');
        if (!tr || !opt.raw) return;
        const idx = Number(tr.dataset.lidx);
        lines[idx].consumable_id = opt.value;
        lines[idx].unit_cost = Number(opt.raw.unit_cost || 0);
        renderModal();
      }
    });
    ov.querySelectorAll('.mi-close').forEach((b) => (b.onclick = () => ov.remove()));
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelectorAll('.mi-qty').forEach((inp) => {
      inp.oninput = () => {
        const tr = inp.closest('tr');
        const idx = Number(tr.dataset.lidx);
        lines[idx].quantity = Number(inp.value || 0);
        tr.querySelector('.mi-sub').innerHTML = `<strong>${formatIdr(lines[idx].quantity * lines[idx].unit_cost)}</strong>`;
        const tot = lines.reduce((s, l) => s + Number(l.quantity || 0) * Number(l.unit_cost || 0), 0);
        ov.querySelector('.mi-total').textContent = formatIdr(tot);
      };
    });
    ov.querySelector('.mi-add-line').onclick = () => {
      lines.push({ consumable_id: '', quantity: 1, unit_cost: 0 });
      renderModal();
    };
    ov.querySelectorAll('.mi-del-line').forEach((b) => {
      b.onclick = () => {
        lines.splice(Number(b.closest('tr').dataset.lidx), 1);
        renderModal();
      };
    });
    ov.querySelector('.mi-form').onsubmit = async (e) => {
      e.preventDefault();
      const valid = lines.filter((l) => l.consumable_id && Number(l.quantity) > 0);
      if (!valid.length) return showToast('Pilih minimal 1 consumable dengan qty > 0', 'error');
      const project_id = ov.querySelector('[data-key="project_id"]')?.value || null;
      const notes = ov.querySelector('.mi-notes')?.value || '';
      try {
        for (const l of valid) {
          await apiRequest('/api/v1/operations/material-issues', {
            method: 'POST',
            body: { consumable_id: l.consumable_id, project_id, quantity: Number(l.quantity), notes }
          });
        }
        showToast(`${valid.length} Material Issue berhasil diproses`, 'success');
        ov.remove();
        if (onCreated) await onCreated();
      } catch (err) { showToast(err.message, 'error'); }
    };
  }
  document.body.appendChild(ov);
  renderModal();
}

export async function renderInventoryPage(container) {
  let activeTab = 'balance';

  async function draw() {
    const [balRes, ledRes, alertRes, prodRes, whRes, consRes, toolsRes, allocRes] = await Promise.all([
      apiRequest('/api/v1/inventory/balance'),
      apiRequest('/api/v1/inventory/ledger'),
      apiRequest('/api/v1/inventory/alerts'),
      apiRequest('/api/v1/master-data/products'),
      apiRequest('/api/v1/master-data/warehouses'),
      apiRequest('/api/v1/master-data/consumables').catch(() => ({ data: [] })),
      apiRequest('/api/v1/operations/tools-tracking?mode=current&limit=100').catch(() => ({ data: { current_items: [] } })),
      apiRequest('/api/v1/logistics/project-allocations').catch(() => ({ data: { allocations: [] } }))
    ]);
    const balance = balRes.data || [];
    const ledger = ledRes.data || [];
    const alerts = alertRes.data || [];
    const products = prodRes.data || [];
    const warehouses = whRes.data || [];
    const consumables = consRes.data || [];
    const tools = (toolsRes.data && toolsRes.data.current_items) ? toolsRes.data.current_items : [];
    const allocations = (allocRes.data && allocRes.data.allocations) ? allocRes.data.allocations : [];

    const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
    const unifiedRows = [];

    for (const b of balance) {
      if (Number(b.qty_on_hand || 0) <= 0) continue;
      unifiedRows.push({
        id: `bal-${b.product_id || b.product_code}-${b.warehouse_id || b.warehouse_name}`,
        category: 'Material',
        code: b.product_code || '-',
        item_name: b.product_name || '-',
        location: `Gudang: ${b.warehouse_name || 'Gudang Utama'}`,
        qty: Number(b.qty_on_hand || 0),
        status: 'Di Gudang'
      });
    }

    for (const c of consumables) {
      const qty = Number(c.stock_qty ?? c.current_stock ?? 0);
      if (qty <= 0) continue;
      const whName = c.warehouse_name || whMap.get(c.warehouse_id) || 'Gudang Utama';
      unifiedRows.push({
        id: `cons-${c.id}`,
        category: 'Consumable',
        code: c.code || '-',
        item_name: `${c.name || '-'}${c.unit ? ' (' + c.unit + ')' : ''}`,
        location: `Gudang: ${whName}`,
        qty,
        status: 'Di Gudang'
      });
    }

    for (const t of tools) {
      const area = t.location_area || 'Gudang';
      if (area === 'Scrapped') continue;
      const locText = area === 'Gudang'
        ? `Gudang: ${t.location_detail || t.warehouse_name || 'Gudang Utama'}`
        : area === 'Proyek'
          ? `Site: ${t.location_detail || t.project_name || '-'}`
          : `${area}: ${t.location_detail || '-'}`;
      unifiedRows.push({
        id: `tool-${t.id}`,
        category: 'Tools',
        code: t.asset_code || '-',
        item_name: t.name || '-',
        location: locText,
        qty: 1,
        status: area === 'Gudang' ? 'Di Gudang' : area === 'Proyek' ? 'Di Site' : area
      });
    }

    for (const a of allocations) {
      const outQty = Number(a.qty_outstanding || 0);
      if (outQty <= 0 || a.item_type === 'tool') continue;
      const catLabel = a.item_type === 'consumable' ? 'Consumable' : 'Material';
      unifiedRows.push({
        id: `site-${a.id}`,
        category: catLabel,
        code: a.item_code || '-',
        item_name: `${a.item_name || '-'}${a.unit ? ' (' + a.unit + ')' : ''}`,
        location: `Site: ${a.project_code ? a.project_code + ' — ' : ''}${a.project_name || '-'}`,
        qty: outQty,
        status: 'Di Site'
      });
    }

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'balance' ? 'active' : ''}" data-itab="balance">Stok Gudang &amp; Site (${unifiedRows.length})</button>
          <button class="tab-pill ${activeTab === 'ledger' ? 'active' : ''}" data-itab="ledger">Stock Ledger &amp; Mutasi</button>
          <button class="tab-pill ${activeTab === 'alerts' ? 'active' : ''}" data-itab="alerts">Reorder Alerts (${alerts.length})</button>
        </div>
        <div id="inv-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-itab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.itab; draw(); };
    });

    const dtRoot = container.querySelector('#inv-dt-root');
    if (activeTab === 'balance') {
      renderInlineDataTable(dtRoot, {
        title: 'Inventory Barang & Alat (Gudang & Site)',
        model: 'stock_balance',
        extraButtons: [
          {
            label: 'Create Surat Jalan',
            icon: 'truck',
            className: 'btn-primary',
            onClick: () => launchTransferSuratJalanModal({ defaultType: 'Project Site', onCreated: draw })
          },
          {
            label: 'Create Pengembalian',
            icon: 'next',
            onClick: () => launchReturnModal({ onReturned: draw })
          }
        ],
        columns: [
          { key: 'category', label: 'Kategori', editable: false, type: 'select', options: ['Material', 'Tools', 'Consumable'], render: (v) => `<span class="badge badge-info">${escapeHtml(v || '-')}</span>` },
          { key: 'code', label: 'Kode', editable: false },
          { key: 'item_name', label: 'Nama Barang / Alat', editable: false },
          { key: 'location', label: 'Location', editable: false },
          { key: 'qty', label: 'Qty', type: 'number', editable: false },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Di Gudang', 'Di Site', 'Dipinjam', 'Workshop'], render: (v) => `<span class="badge ${v === 'Di Gudang' ? 'badge-success' : v === 'Di Site' ? 'badge-warning' : 'badge-info'}">${escapeHtml(v || '-')}</span>` }
        ],
        rows: unifiedRows,
        searchPlaceholder: 'Cari barang, kode, atau location (Gudang / Site)...'
      });
    } else if (activeTab === 'ledger') {
      renderInlineDataTable(dtRoot, {
        title: 'Stock Ledger & Riwayat Mutasi',
        model: 'stock_ledger',
        columns: [
          { key: 'trx_number', label: 'No. Transaksi', editable: false },
          { key: 'trx_type', label: 'Tipe', editable: false, type: 'select', options: ['GRN', 'TRANSFER', 'ADJUSTMENT', 'ISSUE'] },
          { key: 'product_id', label: 'Produk', editable: false, type: 'select', options: products.map((p) => ({ value: p.id, label: p.name })), render: (v, r) => r.product_name || '-' },
          { key: 'warehouse_id', label: 'Gudang', editable: false, type: 'select', options: warehouses.map((w) => ({ value: w.id, label: w.name })), render: (v, r) => r.warehouse_name || '-' },
          { key: 'qty_change', label: 'Qty (+/-)', type: 'number', editable: false },
          { key: 'balance_after', label: 'Saldo Akhir', type: 'number', editable: false }
        ],
        rows: ledger,
        searchPlaceholder: 'Cari riwayat mutasi stok...'
      });
    } else {
      renderInlineDataTable(dtRoot, {
        title: 'Reorder Alerts (Stok di Bawah Minimum)',
        model: 'reorder_alerts',
        columns: [
          { key: 'code', label: 'Kode', editable: false },
          { key: 'name', label: 'Produk', editable: false },
          { key: 'qty_on_hand', label: 'Stok Tersedia', type: 'number', editable: false },
          { key: 'min_stock', label: 'Min Stok', type: 'number', editable: false }
        ],
        rows: alerts
      });
    }
  }

  await draw();
}

export async function renderToolsWorkshopPage(container) {
  let activeTab = 'borrowings';
  let trackState = { page: 1, limit: 25, q: '', area: '' };
  let histState = { page: 1, limit: 25, q: '', activity: '' };
  let scrapState = { page: 1, limit: 25, q: '' };
  let opnameState = {
    view: 'input', // 'input' | 'history'
    warehouse_id: '',
    item_type: 'tool',
    opname_date: new Date().toISOString().slice(0, 10),
    q: '',
    editingId: null,
    histPage: 1,
    histDate: '',
    histMonth: '',
    histYear: '',
    histWh: '',
    histQ: ''
  };

  async function openScrapModal({ prefillTool = null, onCreated } = {}) {
    let products = [];
    let consumables = [];
    let tools = [];
    let warehouses = [];
    try {
      const [pRes, cRes, tRes, wRes] = await Promise.all([
        apiRequest('/api/v1/master-data/products'),
        apiRequest('/api/v1/master-data/consumables'),
        apiRequest('/api/v1/master-data/tools'),
        apiRequest('/api/v1/master-data/warehouses')
      ]);
      products = pRes.data || [];
      consumables = cRes.data || [];
      tools = (tRes.data || []).filter((t) => t.availability_status !== 'Scrapped');
      warehouses = wRes.data || [];
    } catch (err) {
      showToast('Gagal memuat data master scrap: ' + err.message, 'error');
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.zIndex = '10050';

    const today = new Date().toISOString().slice(0, 10);
    let itemType = prefillTool ? 'tool' : 'product';
    let selectedToolId = prefillTool ? String(prefillTool.id || prefillTool.tool_id || '') : '';
    let selectedProductId = '';
    let selectedConsumableId = '';
    let selectedWarehouseId = warehouses[0]?.id || '';

    function renderForm() {
      const itemLabel = itemType === 'product' ? 'Material' : (itemType === 'consumable' ? 'Consumable' : 'Tool / Equipment');
      let itemOpts = [];
      let currentItemVal = '';
      if (itemType === 'product') {
        currentItemVal = selectedProductId;
        itemOpts = products.map((x) => ({
          value: String(x.id),
          label: `${x.code} — ${x.name}`,
          sub: 'Material'
        }));
      } else if (itemType === 'consumable') {
        currentItemVal = selectedConsumableId;
        itemOpts = consumables.map((x) => ({
          value: String(x.id),
          label: `${x.code} — ${x.name}`,
          sub: `Consumable | Stok: ${Number(x.stock_qty || 0)}`
        }));
      } else {
        currentItemVal = selectedToolId;
        itemOpts = tools.map((x) => ({
          value: String(x.id),
          label: `${x.asset_code} — ${x.name}`,
          sub: `Tool / Equipment | ${x.availability_status || 'Available'}`
        }));
      }
      const warehouseOpts = warehouses.map((w) => ({
        value: String(w.id),
        label: w.name,
        sub: w.code || ''
      }));

      overlay.innerHTML = `
        <div class="modal-card" style="width:min(540px,95vw);padding:0;overflow:hidden;">
          <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:14.5px;">Buat Dokumen Scrap / Afkir</strong>
            <button type="button" class="btn btn-sm scr-close">Tutup</button>
          </div>
          <form id="scr-form" style="padding:16px;display:flex;flex-direction:column;gap:12px;">
            <div class="form-grid" style="grid-template-columns:1fr 1fr;gap:10px;">
              <div class="form-group">
                <label>Tipe Item *</label>
                <select name="item_type" id="scr-type">
                  <option value="product" ${itemType === 'product' ? 'selected' : ''}>Material</option>
                  <option value="consumable" ${itemType === 'consumable' ? 'selected' : ''}>Consumable</option>
                  <option value="tool" ${itemType === 'tool' ? 'selected' : ''}>Tool / Equipment</option>
                </select>
              </div>
              <div class="form-group">
                <label>Tanggal Scrap *</label>
                <input type="date" name="scrap_date" value="${today}" required />
              </div>
            </div>
            <div class="form-group">
              <label>Cari ${itemLabel} *</label>
              ${renderAutocompleteField({
                key: 'scr_item_id',
                value: currentItemVal,
                options: itemOpts,
                placeholder: `Ketik kode atau nama ${itemLabel.toLowerCase()}...`,
                inputClass: 'inline-input scr-ac-item'
              })}
            </div>
            <div class="form-grid" style="grid-template-columns:1fr 1fr;gap:10px;">
              <div class="form-group">
                <label>Gudang ${itemType === 'product' ? '*' : '(Opsional)'}</label>
                ${renderAutocompleteField({
                  key: 'scr_warehouse_id',
                  value: String(selectedWarehouseId || ''),
                  options: warehouseOpts,
                  placeholder: 'Ketik nama gudang...',
                  inputClass: 'inline-input scr-ac-wh'
                })}
              </div>
              <div class="form-group">
                <label>Qty *</label>
                <input type="number" name="qty" id="scr-qty" min="1" step="1" value="1" ${itemType === 'tool' ? 'readonly' : ''} required />
              </div>
            </div>
            <div class="form-group">
              <label>Estimasi Kerugian (Rp) — kosongkan/0 untuk hitung otomatis</label>
              <input type="number" name="estimated_loss" min="0" step="1" value="0" />
            </div>
            <div class="form-group">
              <label>Alasan Scrap *</label>
              <input type="text" name="reason" placeholder="Contoh: Rusak berat, patah, kadaluarsa, tidak layak pakai..." required />
            </div>
            <div class="form-group">
              <label>Catatan Tambahan</label>
              <textarea name="notes" rows="2" placeholder="Opsional..."></textarea>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
              <button type="button" class="btn scr-close">Batal</button>
              <button type="submit" class="btn btn-primary">Simpan Dokumen Scrap</button>
            </div>
          </form>
        </div>
      `;

      initAutocompletes(overlay, (key, val) => {
        if (key === 'scr_item_id') {
          if (itemType === 'product') selectedProductId = String(val || '');
          else if (itemType === 'consumable') selectedConsumableId = String(val || '');
          else selectedToolId = String(val || '');
        } else if (key === 'scr_warehouse_id') {
          selectedWarehouseId = String(val || '');
        }
      });

      overlay.querySelectorAll('.scr-close').forEach((b) => { b.onclick = () => overlay.remove(); });
      overlay.querySelector('#scr-type').onchange = (e) => {
        itemType = e.target.value;
        renderForm();
      };

      overlay.querySelector('#scr-form').onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const itemId = String(itemType === 'product' ? selectedProductId : (itemType === 'consumable' ? selectedConsumableId : selectedToolId)).trim();
        if (!itemId) return showToast(`Pilih ${itemLabel} terlebih dahulu`, 'error');
        if (itemType === 'product' && !selectedWarehouseId) return showToast('Gudang wajib dipilih untuk scrap Material', 'error');
        const payload = {
          item_type: itemType,
          scrap_date: String(fd.get('scrap_date') || today),
          warehouse_id: String(selectedWarehouseId || '') || null,
          qty: Number(fd.get('qty') || 1),
          estimated_loss: Number(fd.get('estimated_loss') || 0),
          reason: String(fd.get('reason') || '').trim(),
          notes: String(fd.get('notes') || '').trim()
        };
        if (itemType === 'product') payload.product_id = itemId;
        else if (itemType === 'consumable') payload.consumable_id = itemId;
        else payload.tool_id = itemId;

        try {
          const res = await apiRequest('/api/v1/operations/scraps', { method: 'POST', body: payload });
          showToast(`Dokumen Scrap ${res.data?.scrap_number || ''} berhasil dibuat`, 'success');
          overlay.remove();
          if (onCreated) await onCreated();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    }

    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    document.body.appendChild(overlay);
    renderForm();
  }

  function renderServerPager(el, pagination, onPage) {
    const total = Number(pagination.total || 0);
    const page = Number(pagination.page || 1);
    const limit = Number(pagination.limit || 25);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:var(--text-secondary);">
        <span>Menampilkan halaman ${page} dari ${totalPages} (Total: ${total} data)</span>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-sm pg-prev" ${page <= 1 ? 'disabled' : ''}>&larr; Sebelumnya</button>
          <button type="button" class="btn btn-sm pg-next" ${page >= totalPages ? 'disabled' : ''}>Berikutnya &rarr;</button>
        </div>
      </div>
    `;
    const prev = el.querySelector('.pg-prev');
    const next = el.querySelector('.pg-next');
    if (prev) prev.onclick = () => { if (page > 1) onPage(page - 1); };
    if (next) next.onclick = () => { if (page < totalPages) onPage(page + 1); };
  }

  async function draw() {
    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'borrowings' ? 'active' : ''}" data-twtab="borrowings">Peminjaman Alat</button>
          <button class="tab-pill ${activeTab === 'tracking' ? 'active' : ''}" data-twtab="tracking">Posisi Alat</button>
          <button class="tab-pill ${activeTab === 'history' ? 'active' : ''}" data-twtab="history">Riwayat Pergerakan</button>
          <button class="tab-pill ${activeTab === 'opname' ? 'active' : ''}" data-twtab="opname">Stock Opname</button>
          <button class="tab-pill ${activeTab === 'scrap' ? 'active' : ''}" data-twtab="scrap">Scrap / Afkir</button>
          <button class="tab-pill ${activeTab === 'wo' ? 'active' : ''}" data-twtab="wo">Workshop Work Orders</button>
        </div>
        <div id="tw-dt-root"><div style="padding:20px;color:var(--text-muted);">Memuat data...</div></div>
      </div>
    `;

    container.querySelectorAll('[data-twtab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.twtab; draw(); };
    });

    const dtRoot = container.querySelector('#tw-dt-root');

    if (activeTab === 'borrowings') {
      const [borRes, toolsRes, projRes] = await Promise.all([
        apiRequest('/api/v1/operations/borrowings'),
        apiRequest('/api/v1/master-data/tools'),
        apiRequest('/api/v1/master-data/projects')
      ]);
      const borrowings = borRes.data || [];
      const tools = (toolsRes.data || []).filter((t) => t.availability_status !== 'Scrapped');
      const projects = (projRes.data || []).filter(isActiveProject);

      renderInlineDataTable(dtRoot, {
        title: 'Peminjaman & Pengembalian Alat (Perorangan: WI / QC / Teknisi)',
        model: 'tool_borrowings',
        extraButtons: [
          {
            label: '+ Buat Peminjaman Alat',
            icon: 'tools',
            onClick: () => openBorrowingModal({ tools, projects, onCreated: draw })
          },
          {
            label: '+ Pengembalian Alat',
            icon: 'next',
            onClick: () => openReturnBorrowingModal(borrowings, async () => { await draw(); })
          }
        ],
        columns: [
          { key: 'borrowing_number', label: 'No. Pinjam', editable: false },
          { key: 'borrower_name', label: 'Peminjam', render: (v, r) => `${escapeHtml(v)} <span style="font-size:11px;color:var(--text-muted);">(${escapeHtml(r.borrower_role || 'Teknisi')})</span>` },
          { key: 'project_id', label: 'Proyek', type: 'select', options: [{ value: '', label: '-- Umum --' }, ...projects.map((p) => ({ value: p.id, label: p.name }))], render: (v, r) => escapeHtml(r.project_name || '-') },
          { key: 'expected_return_date', label: 'Tgl Kembali', type: 'date' },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Borrowed', 'Returned', 'Cancelled'], render: (v) => `<span class="badge ${v === 'Returned' ? 'badge-success' : 'badge-info'}">${escapeHtml(v || 'Borrowed')}</span>` }
        ],
        rows: borrowings,
        searchPlaceholder: 'Cari peminjaman alat...',
        customActions: [
          {
            label: 'Approve',
            icon: 'check',
            onClick: async (row) => {
              await apiRequest(`/api/v1/operations/borrowings/${row.id}/approve`, { method: 'POST', body: {} });
              showToast('Peminjaman alat disetujui', 'success');
              await draw();
            }
          },
          {
            label: 'Kembalikan',
            icon: 'next',
            onClick: (row) => openReturnBorrowingModal(row, async () => { await draw(); })
          }
        ]
      });
    } else if (activeTab === 'tracking') {
      const qs = new URLSearchParams({
        mode: 'current',
        page: String(trackState.page),
        limit: String(trackState.limit),
        q: trackState.q,
        area: trackState.area
      });
      const res = await apiRequest(`/api/v1/operations/tools-tracking?${qs.toString()}`);
      const d = res.data || {};
      const sum = d.summary || {};
      const rows = d.current || [];
      const pag = d.pagination || { page: 1, limit: 25, total: rows.length };

      dtRoot.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:14px;">
          <div class="card" style="padding:10px 14px;margin:0;"><div style="font-size:11.5px;color:var(--text-secondary);">Di Gudang</div><strong style="font-size:20px;color:#059669;">${sum.Gudang || 0}</strong></div>
          <div class="card" style="padding:10px 14px;margin:0;"><div style="font-size:11.5px;color:var(--text-secondary);">Di Proyek / Site</div><strong style="font-size:20px;color:#2563eb;">${sum.Proyek || 0}</strong></div>
          <div class="card" style="padding:10px 14px;margin:0;"><div style="font-size:11.5px;color:var(--text-secondary);">Sedang Dipinjam</div><strong style="font-size:20px;color:#d97706;">${sum.Dipinjam || 0}</strong></div>
          <div class="card" style="padding:10px 14px;margin:0;"><div style="font-size:11.5px;color:var(--text-secondary);">Di Workshop / Repair</div><strong style="font-size:20px;color:#dc2626;">${sum.Workshop || 0}</strong></div>
          <div class="card" style="padding:10px 14px;margin:0;"><div style="font-size:11.5px;color:var(--text-secondary);">Scrap / Afkir</div><strong style="font-size:20px;color:var(--text-muted);">${sum.Scrapped || 0}</strong></div>
        </div>
        <div class="toolbar" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:15px;">Posisi Tools &amp; Equipment Saat Ini</strong>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="text" class="trk-q" value="${escapeHtml(trackState.q)}" placeholder="Cari kode, nama alat, proyek..." style="min-width:220px;" />
            <select class="trk-area">
              <option value="">Semua Area</option>
              <option value="Gudang" ${trackState.area === 'Gudang' ? 'selected' : ''}>Gudang</option>
              <option value="Proyek" ${trackState.area === 'Proyek' ? 'selected' : ''}>Proyek / Site</option>
              <option value="Dipinjam" ${trackState.area === 'Dipinjam' ? 'selected' : ''}>Dipinjam</option>
              <option value="Workshop" ${trackState.area === 'Workshop' ? 'selected' : ''}>Workshop</option>
              <option value="Scrapped" ${trackState.area === 'Scrapped' ? 'selected' : ''}>Scrapped</option>
            </select>
            <button type="button" class="btn btn-sm btn-primary trk-go">Filter</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr><th>Kode Alat</th><th>Nama Tools / Equipment</th><th>Kategori</th><th>Area</th><th>Posisi Sekarang</th><th>Pemegang / Ref</th><th>Kondisi</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((r) => {
                const cls = r.location_type === 'Gudang' ? 'badge-success' : (r.location_type === 'Workshop' || r.location_type === 'Hilang' || r.location_type === 'Scrapped' ? 'badge-danger' : 'badge-info');
                return `
                  <tr>
                    <td><strong>${escapeHtml(r.asset_code)}</strong></td>
                    <td>${escapeHtml(r.name)}</td>
                    <td>${escapeHtml(r.category)}</td>
                    <td><span class="badge ${cls}">${escapeHtml(r.location_type)}</span></td>
                    <td><strong>${escapeHtml(r.current_location)}</strong></td>
                    <td>${escapeHtml(r.holder_ref)}</td>
                    <td>${escapeHtml(r.condition_status)}</td>
                    <td>${r.location_type !== 'Scrapped' ? `<button type="button" class="btn btn-sm btn-danger trk-scrap" data-tid="${escapeHtml(r.id)}">${iconHtml('trash', 12)} Scrap</button>` : '<span style="font-size:11px;color:var(--text-muted);">Non-Aktif</span>'}</td>
                  </tr>
                `;
              }).join('') : '<tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:16px;">Tidak ada data alat</td></tr>'}
            </tbody>
          </table>
        </div>
        <div id="trk-pager"></div>
      `;
      renderServerPager(dtRoot.querySelector('#trk-pager'), pag, (p) => { trackState.page = p; draw(); });
      dtRoot.querySelector('.trk-go').onclick = () => {
        trackState.q = dtRoot.querySelector('.trk-q').value;
        trackState.area = dtRoot.querySelector('.trk-area').value;
        trackState.page = 1;
        draw();
      };
      dtRoot.querySelector('.trk-q').onkeydown = (e) => { if (e.key === 'Enter') dtRoot.querySelector('.trk-go').click(); };
      dtRoot.querySelector('.trk-area').onchange = () => dtRoot.querySelector('.trk-go').click();
      dtRoot.querySelectorAll('.trk-scrap').forEach((b) => {
        b.onclick = () => {
          const picked = rows.find((x) => x.id === b.dataset.tid);
          openScrapModal({ prefillTool: picked, onCreated: draw });
        };
      });
    } else if (activeTab === 'history') {
      const qs = new URLSearchParams({
        mode: 'history',
        page: String(histState.page),
        limit: String(histState.limit),
        q: histState.q,
        activity: histState.activity
      });
      const res = await apiRequest(`/api/v1/operations/tools-tracking?${qs.toString()}`);
      const d = res.data || {};
      const rows = d.history || [];
      const pag = d.pagination || { page: 1, limit: 25, total: rows.length };

      dtRoot.innerHTML = `
        <div class="toolbar" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:15px;">Riwayat Pergerakan Tools &amp; Equipment</strong>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="text" class="hst-q" value="${escapeHtml(histState.q)}" placeholder="Cari no. dokumen, alat, proyek..." style="min-width:220px;" />
            <select class="hst-act">
              <option value="">Semua Aktivitas</option>
              <option value="Kirim ke Site (SJ)" ${histState.activity === 'Kirim ke Site (SJ)' ? 'selected' : ''}>Kirim ke Site (SJ)</option>
              <option value="Kembali dari Site" ${histState.activity === 'Kembali dari Site' ? 'selected' : ''}>Kembali dari Site</option>
              <option value="Peminjaman Alat" ${histState.activity === 'Peminjaman Alat' ? 'selected' : ''}>Peminjaman Alat</option>
              <option value="Workshop / Maintenance" ${histState.activity === 'Workshop / Maintenance' ? 'selected' : ''}>Workshop / Maintenance</option>
              <option value="Scrap / Afkir" ${histState.activity === 'Scrap / Afkir' ? 'selected' : ''}>Scrap / Afkir</option>
            </select>
            <button type="button" class="btn btn-sm btn-primary hst-go">Filter</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr><th>Tanggal</th><th>No. Dokumen</th><th>Aktivitas</th><th>Kode Alat</th><th>Nama Alat</th><th>Proyek / Lokasi</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((h) => `
                <tr>
                  <td>${escapeHtml(String(h.event_date || '').slice(0, 16).replace('T', ' '))}</td>
                  <td><strong>${escapeHtml(h.doc_number || '-')}</strong></td>
                  <td><span class="badge badge-info">${escapeHtml(h.activity_type || '-')}</span></td>
                  <td>${escapeHtml(h.asset_code || '-')}</td>
                  <td>${escapeHtml(h.tool_name || '-')}</td>
                  <td>${escapeHtml(h.location_name || '-')}</td>
                  <td>${escapeHtml(h.status || '-')}</td>
                </tr>
              `).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:16px;">Belum ada riwayat pergerakan alat</td></tr>'}
            </tbody>
          </table>
        </div>
        <div id="hst-pager"></div>
      `;
      renderServerPager(dtRoot.querySelector('#hst-pager'), pag, (p) => { histState.page = p; draw(); });
      dtRoot.querySelector('.hst-go').onclick = () => {
        histState.q = dtRoot.querySelector('.hst-q').value;
        histState.activity = dtRoot.querySelector('.hst-act').value;
        histState.page = 1;
        draw();
      };
      dtRoot.querySelector('.hst-q').onkeydown = (e) => { if (e.key === 'Enter') dtRoot.querySelector('.hst-go').click(); };
      dtRoot.querySelector('.hst-act').onchange = () => dtRoot.querySelector('.hst-go').click();
    } else if (activeTab === 'scrap') {
      const qs = new URLSearchParams({
        page: String(scrapState.page),
        limit: String(scrapState.limit),
        q: scrapState.q
      });
      const res = await apiRequest(`/api/v1/operations/scraps?${qs.toString()}`);
      const rows = res.data || [];
      const pag = res.pagination || { page: 1, limit: 25, total: rows.length };

      dtRoot.innerHTML = `
        <div class="toolbar" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:15px;">Scrap / Afkir (Penghapusan Barang &amp; Alat Rusak)</strong>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="text" class="scr-q" value="${escapeHtml(scrapState.q)}" placeholder="Cari no. scrap, barang, alasan..." style="min-width:210px;" />
            <button type="button" class="btn btn-sm scr-go">Cari</button>
            <button type="button" class="btn btn-sm btn-primary" id="btn-new-scrap">+ Buat Dokumen Scrap</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="erp-table">
            <thead>
              <tr><th>No. Scrap</th><th>Tanggal</th><th>Tipe</th><th>Kode</th><th>Nama Barang / Alat</th><th>Gudang</th><th style="text-align:right;">Qty</th><th style="text-align:right;">Est. Kerugian</th><th>Alasan</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map((r) => `
                <tr>
                  <td><strong>${escapeHtml(r.scrap_number)}</strong></td>
                  <td>${escapeHtml(r.scrap_date || '-')}</td>
                  <td><span class="badge badge-danger">${escapeHtml(String(r.item_type || '').toUpperCase())}</span></td>
                  <td>${escapeHtml(r.item_code || '-')}</td>
                  <td>${escapeHtml(r.item_name || '-')}</td>
                  <td>${escapeHtml(r.warehouse_name || '-')}</td>
                  <td style="text-align:right;">${Number(r.qty || 0)}</td>
                  <td style="text-align:right;">${formatIdr(r.estimated_loss || 0)}</td>
                  <td>${escapeHtml(r.reason || '-')}</td>
                  <td><button type="button" class="btn btn-sm scr-print" data-sid="${escapeHtml(r.id)}">${iconHtml('print', 12)} Print</button></td>
                </tr>
              `).join('') : '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:16px;">Belum ada dokumen scrap</td></tr>'}
            </tbody>
          </table>
        </div>
        <div id="scr-pager"></div>
      `;
      renderServerPager(dtRoot.querySelector('#scr-pager'), pag, (p) => { scrapState.page = p; draw(); });
      dtRoot.querySelector('.scr-go').onclick = () => {
        scrapState.q = dtRoot.querySelector('.scr-q').value;
        scrapState.page = 1;
        draw();
      };
      dtRoot.querySelector('.scr-q').onkeydown = (e) => { if (e.key === 'Enter') dtRoot.querySelector('.scr-go').click(); };
      dtRoot.querySelector('#btn-new-scrap').onclick = () => openScrapModal({ onCreated: draw });
      dtRoot.querySelectorAll('.scr-print').forEach((b) => {
        b.onclick = () => {
          const r = rows.find((x) => x.id === b.dataset.sid);
          if (!r) return;
          openPrintPreviewModal({
            title: 'Berita Acara Scrap / Afkir',
            docType: 'BERITA ACARA SCRAP',
            docNumber: r.scrap_number,
            docDate: r.scrap_date,
            status: 'Scrapped',
            metaPairs: [
              { label: 'No. Scrap', value: r.scrap_number },
              { label: 'Tanggal', value: r.scrap_date },
              { label: 'Gudang', value: r.warehouse_name || '-' },
              { label: 'Dibuat Oleh', value: r.created_by_name || '-' }
            ],
            columns: [
              { key: '__no', label: 'No', align: 'center', width: '40px' },
              { key: 'item_type', label: 'Tipe', width: '90px' },
              { key: 'item_code', label: 'Kode', width: '100px' },
              { key: 'item_name', label: 'Nama Barang / Alat' },
              { key: 'qty', label: 'Qty', align: 'right', width: '60px' },
              { key: 'estimated_loss', label: 'Est. Nilai', align: 'right', format: (v) => formatIdr(v) }
            ],
            rows: [{ item_type: String(r.item_type || '').toUpperCase(), item_code: r.item_code || '-', item_name: r.item_name, qty: r.qty, estimated_loss: r.estimated_loss }],
            summaryPairs: [{ label: 'Total Estimasi Nilai Scrap', value: formatIdr(r.estimated_loss || 0), highlight: true }],
            notes: `Alasan: ${r.reason || '-'}${r.notes ? ` | Catatan: ${r.notes}` : ''}`,
            signatures: [
              { role: 'Kepala Gudang / Workshop' },
              { role: 'Diperiksa Oleh (QC)' },
              { role: 'Disetujui Oleh (Manager)' }
            ]
          });
        };
      });
    } else if (activeTab === 'opname') {
      const whRes = await apiRequest('/api/v1/master-data/warehouses');
      const warehouses = whRes.data || [];
      if (!opnameState.warehouse_id && warehouses.length) opnameState.warehouse_id = warehouses[0].id;

      if (opnameState.view === 'input') {
        const qs = new URLSearchParams({
          item_type: opnameState.item_type,
          warehouse_id: opnameState.warehouse_id,
          q: opnameState.q
        });
        const itemsRes = await apiRequest(`/api/v1/operations/opname-items?${qs.toString()}`);
        const items = itemsRes.data || [];

        dtRoot.innerHTML = `
          <div class="toolbar" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <strong style="font-size:15px;">Stock Opname (Double-Click Baris untuk Edit)</strong>
              <button type="button" class="btn btn-sm btn-primary" disabled>Input Opname</button>
              <button type="button" class="btn btn-sm opn-to-hist">Riwayat &amp; Print Opname</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm opn-print-sheet">${iconHtml('print', 13)} Print Kertas Kerja</button>
            </div>
          </div>
          <div class="form-grid" style="margin-bottom:10px;">
            <div class="form-group">
              <label>Gudang</label>
              ${renderAutocompleteField({
                key: 'opn_wh_id',
                value: opnameState.warehouse_id,
                options: [{ value: '', label: '-- Semua Gudang --', sub: '' }, ...warehouses.map((w) => ({ value: w.id, label: w.name, sub: w.code || '' }))],
                placeholder: 'Ketik nama gudang...',
                inputClass: 'opn-wh-ac'
              })}
            </div>
            <div class="form-group">
              <label>Tipe Item</label>
              <select class="opn-type">
                <option value="tool" ${opnameState.item_type === 'tool' ? 'selected' : ''}>Tools &amp; Equipment</option>
                <option value="product" ${opnameState.item_type === 'product' ? 'selected' : ''}>Barang / Material (Product)</option>
                <option value="consumable" ${opnameState.item_type === 'consumable' ? 'selected' : ''}>Consumables</option>
              </select>
            </div>
            <div class="form-group">
              <label>Tanggal Opname</label>
              <input type="date" class="opn-date" value="${escapeHtml(opnameState.opname_date)}" />
            </div>
            <div class="form-group">
              <label>Cari Kode / Nama</label>
              <input type="text" class="opn-q" value="${escapeHtml(opnameState.q)}" placeholder="Ketik kode atau nama lalu Enter..." />
            </div>
          </div>
          <div class="table-wrap">
            <table class="erp-table">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Tools / Barang</th>
                  <th>Kategori</th>
                  <th>Gudang</th>
                  <th style="text-align:right;">Qty Sistem</th>
                  <th>Kondisi Sistem</th>
                  <th style="text-align:right;">Qty Fisik</th>
                  <th>Kondisi Fisik</th>
                  <th>Catatan Opname</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${items.length ? items.map((it) => {
                  const isEd = String(opnameState.editingId) === String(it.id);
                  return `
                    <tr data-opid="${escapeHtml(it.id)}" class="${isEd ? 'editing-row' : ''}" style="cursor:pointer;">
                      <td><strong>${escapeHtml(it.code || '-')}</strong></td>
                      <td>${escapeHtml(it.name)}</td>
                      <td>${escapeHtml(it.category || '-')}</td>
                      <td>${escapeHtml(it.warehouse_name || '-')}</td>
                      <td style="text-align:right;">${Number(it.system_qty || 0)}</td>
                      <td><span class="badge ${it.system_condition === 'Good' ? 'badge-success' : 'badge-danger'}">${escapeHtml(it.system_condition || 'Good')}</span></td>
                      ${isEd ? `
                        <td><input type="number" min="0" step="any" class="inline-input opn-ed-qty" value="${Number(it.system_qty || 0)}" style="width:75px;" /></td>
                        <td>
                          <select class="inline-input opn-ed-cond">
                            <option value="Good" ${it.system_condition === 'Good' ? 'selected' : ''}>Good</option>
                            <option value="Damaged" ${it.system_condition === 'Damaged' ? 'selected' : ''}>Damaged</option>
                            <option value="Lost" ${it.system_condition === 'Lost' ? 'selected' : ''}>Lost</option>
                          </select>
                        </td>
                        <td><input type="text" class="inline-input opn-ed-notes" placeholder="Catatan opname..." style="min-width:160px;" /></td>
                        <td style="white-space:nowrap;">
                          <button type="button" class="btn btn-sm btn-success opn-save">${iconHtml('save', 12)} Simpan</button>
                          <button type="button" class="btn btn-sm opn-cancel">${iconHtml('cancel', 12)}</button>
                        </td>
                      ` : `
                        <td style="text-align:right;color:var(--text-muted);">${Number(it.system_qty || 0)}</td>
                        <td style="color:var(--text-muted);">${escapeHtml(it.system_condition || 'Good')}</td>
                        <td style="color:var(--text-muted);font-size:11.5px;">Double-click untuk opname</td>
                        <td><button type="button" class="btn btn-sm opn-edit">${iconHtml('edit', 12)}</button></td>
                      `}
                    </tr>
                  `;
                }).join('') : '<tr><td colspan="10" style="text-align:center;color:var(--text-muted);padding:16px;">Tidak ada item di gudang ini</td></tr>'}
              </tbody>
            </table>
          </div>
        `;

        dtRoot.querySelector('.opn-to-hist').onclick = () => { opnameState.view = 'history'; draw(); };
        initAutocompletes(dtRoot, (opt, wrap) => {
          const hidden = wrap.querySelector('.ac-value-input');
          if (hidden && hidden.dataset.key === 'opn_wh_id') { opnameState.warehouse_id = opt.value; opnameState.editingId = null; draw(); }
        });
        dtRoot.querySelector('.opn-type').onchange = (e) => { opnameState.item_type = e.target.value; opnameState.editingId = null; draw(); };
        dtRoot.querySelector('.opn-date').onchange = (e) => { opnameState.opname_date = e.target.value; };
        dtRoot.querySelector('.opn-q').onkeydown = (e) => {
          if (e.key === 'Enter') { opnameState.q = e.target.value; opnameState.editingId = null; draw(); }
        };

        dtRoot.querySelector('.opn-print-sheet').onclick = () => {
          if (!items.length) return showToast('Tidak ada data untuk dicetak', 'info');
          openPrintPreviewModal({
            title: 'Kertas Kerja Stock Opname',
            docType: 'STOCK OPNAME WORKSHEET',
            docNumber: `OPN-${opnameState.opname_date.replace(/-/g, '')}`,
            docDate: opnameState.opname_date,
            status: opnameState.item_type.toUpperCase(),
            metaPairs: [
              { label: 'Tanggal Opname', value: opnameState.opname_date },
              { label: 'Gudang', value: warehouses.find((w) => w.id === opnameState.warehouse_id)?.name || 'Semua Gudang' },
              { label: 'Tipe Item', value: opnameState.item_type },
              { label: 'Jumlah Item', value: `${items.length} item` }
            ],
            columns: [
              { key: '__no', label: 'No', align: 'center', width: '40px' },
              { key: 'code', label: 'Kode', width: '100px' },
              { key: 'name', label: 'Nama Tools / Barang' },
              { key: 'category', label: 'Kategori', width: '100px' },
              { key: 'system_qty', label: 'Qty Sistem', align: 'right', width: '75px' },
              { key: 'system_condition', label: 'Kondisi Sistem', width: '95px' },
              { key: 'physical_blank', label: 'Qty Fisik', width: '75px' },
              { key: 'notes_blank', label: 'Catatan' }
            ],
            rows: items.map((it) => ({ ...it, physical_blank: '_______', notes_blank: '' })),
            signatures: [{ role: 'Petugas Opname' }, { role: 'Kepala Gudang' }, { role: 'Auditor / Manager' }]
          });
        };

        dtRoot.querySelectorAll('tr[data-opid]').forEach((tr) => {
          const id = tr.dataset.opid;
          const item = items.find((x) => String(x.id) === String(id));
          if (!item) return;

          if (String(opnameState.editingId) !== String(id)) {
            tr.ondblclick = () => { opnameState.editingId = id; draw(); };
            const eb = tr.querySelector('.opn-edit');
            if (eb) eb.onclick = () => { opnameState.editingId = id; draw(); };
          } else {
            const qtyInp = tr.querySelector('.opn-ed-qty');
            const condSel = tr.querySelector('.opn-ed-cond');
            const notesInp = tr.querySelector('.opn-ed-notes');
            const saveFn = async () => {
              try {
                await apiRequest('/api/v1/operations/opname', {
                  method: 'POST',
                  body: {
                    opname_date: opnameState.opname_date,
                    warehouse_id: opnameState.warehouse_id || item.warehouse_id || null,
                    item_type: opnameState.item_type,
                    tool_id: opnameState.item_type === 'tool' ? item.id : null,
                    product_id: opnameState.item_type === 'product' ? item.id : null,
                    consumable_id: opnameState.item_type === 'consumable' ? item.id : null,
                    system_qty: Number(item.system_qty || 0),
                    physical_qty: Number(qtyInp.value || 0),
                    system_condition: item.system_condition || 'Good',
                    physical_condition: condSel.value,
                    notes: notesInp.value.trim()
                  }
                });
                showToast(`Opname ${item.name} tersimpan`, 'success');
                opnameState.editingId = null;
                await draw();
              } catch (err) {
                showToast(err.message, 'error');
              }
            };
            tr.querySelector('.opn-save').onclick = saveFn;
            tr.querySelector('.opn-cancel').onclick = () => { opnameState.editingId = null; draw(); };
            tr.onkeydown = (e) => {
              if (e.key === 'Enter') { e.preventDefault(); saveFn(); }
              if (e.key === 'Escape') { opnameState.editingId = null; draw(); }
            };
            if (notesInp) notesInp.focus();
          }
        });
      } else {
        const qs = new URLSearchParams({
          page: String(opnameState.histPage),
          limit: '25',
          date: opnameState.histDate,
          month: opnameState.histMonth,
          year: opnameState.histYear,
          warehouse_id: opnameState.histWh,
          q: opnameState.histQ
        });
        const histRes = await apiRequest(`/api/v1/operations/opname-history?${qs.toString()}`);
        const hRows = histRes.data || [];
        const hPag = histRes.pagination || { page: 1, limit: 25, total: hRows.length };

        dtRoot.innerHTML = `
          <div class="toolbar" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <strong style="font-size:15px;">Riwayat Stock Opname</strong>
              <button type="button" class="btn btn-sm opn-to-input">Input Opname</button>
              <button type="button" class="btn btn-sm btn-primary" disabled>Riwayat &amp; Print Opname</button>
            </div>
            <button type="button" class="btn btn-sm btn-primary opn-print-hist">${iconHtml('print', 13)} Print / PDF Hasil Opname</button>
          </div>
          <div class="form-grid" style="margin-bottom:10px;">
            <div class="form-group">
              <label>Filter Tanggal</label>
              <input type="date" class="opnh-date" value="${escapeHtml(opnameState.histDate)}" />
            </div>
            <div class="form-group">
              <label>Filter Bulan</label>
              <input type="month" class="opnh-month" value="${escapeHtml(opnameState.histMonth)}" />
            </div>
            <div class="form-group">
              <label>Filter Tahun</label>
              <input type="number" min="2020" max="2099" class="opnh-year" value="${escapeHtml(opnameState.histYear)}" placeholder="Contoh: 2026" />
            </div>
            <div class="form-group">
              <label>Gudang</label>
              ${renderAutocompleteField({
                key: 'opnh_wh_id',
                value: opnameState.histWh,
                options: [{ value: '', label: '-- Semua Gudang --', sub: '' }, ...warehouses.map((w) => ({ value: w.id, label: w.name, sub: w.code || '' }))],
                placeholder: 'Ketik nama gudang...',
                inputClass: 'opnh-wh-ac'
              })}
            </div>
            <div class="form-group">
              <label>Cari</label>
              <input type="text" class="opnh-q" value="${escapeHtml(opnameState.histQ)}" placeholder="No. opname, barang, catatan..." />
            </div>
          </div>
          <div style="margin-bottom:10px;display:flex;gap:8px;">
            <button type="button" class="btn btn-sm btn-primary opnh-go">Terapkan Filter</button>
            <button type="button" class="btn btn-sm opnh-reset">Reset Filter</button>
          </div>
          <div class="table-wrap">
            <table class="erp-table">
              <thead>
                <tr><th>No. Opname</th><th>Tanggal</th><th>Gudang</th><th>Tipe</th><th>Kode</th><th>Nama Barang / Alat</th><th style="text-align:right;">Sistem</th><th style="text-align:right;">Fisik</th><th style="text-align:right;">Selisih</th><th>Kondisi</th><th>Catatan</th><th>Petugas</th></tr>
              </thead>
              <tbody>
                ${hRows.length ? hRows.map((r) => `
                  <tr>
                    <td><strong>${escapeHtml(r.opname_number)}</strong></td>
                    <td>${escapeHtml(r.opname_date)}</td>
                    <td>${escapeHtml(r.warehouse_name || '-')}</td>
                    <td><span class="badge badge-info">${escapeHtml(String(r.item_type || '').toUpperCase())}</span></td>
                    <td>${escapeHtml(r.item_code || '-')}</td>
                    <td>${escapeHtml(r.item_name)}</td>
                    <td style="text-align:right;">${Number(r.system_qty || 0)}</td>
                    <td style="text-align:right;"><strong>${Number(r.physical_qty || 0)}</strong></td>
                    <td style="text-align:right;"><span class="badge ${Number(r.variance_qty) === 0 ? 'badge-success' : 'badge-danger'}">${Number(r.variance_qty || 0)}</span></td>
                    <td>${escapeHtml(r.physical_condition || '-')}</td>
                    <td>${escapeHtml(r.notes || '-')}</td>
                    <td>${escapeHtml(r.created_by_name || '-')}</td>
                  </tr>
                `).join('') : '<tr><td colspan="12" style="text-align:center;color:var(--text-muted);padding:16px;">Belum ada riwayat opname sesuai filter</td></tr>'}
              </tbody>
            </table>
          </div>
          <div id="opnh-pager"></div>
        `;
        renderServerPager(dtRoot.querySelector('#opnh-pager'), hPag, (p) => { opnameState.histPage = p; draw(); });
        initAutocompletes(dtRoot);
        dtRoot.querySelector('.opn-to-input').onclick = () => { opnameState.view = 'input'; draw(); };
        dtRoot.querySelector('.opnh-go').onclick = () => {
          opnameState.histDate = dtRoot.querySelector('.opnh-date').value;
          opnameState.histMonth = dtRoot.querySelector('.opnh-month').value;
          opnameState.histYear = dtRoot.querySelector('.opnh-year').value;
          opnameState.histWh = dtRoot.querySelector('[data-key="opnh_wh_id"]')?.value || '';
          opnameState.histQ = dtRoot.querySelector('.opnh-q').value;
          opnameState.histPage = 1;
          draw();
        };
        dtRoot.querySelector('.opnh-reset').onclick = () => {
          opnameState.histDate = ''; opnameState.histMonth = ''; opnameState.histYear = ''; opnameState.histWh = ''; opnameState.histQ = ''; opnameState.histPage = 1;
          draw();
        };
        dtRoot.querySelector('.opn-print-hist').onclick = () => {
          if (!hRows.length) return showToast('Tidak ada data opname untuk dicetak', 'info');
          openPrintPreviewModal({
            title: 'Laporan Hasil Stock Opname',
            docType: 'BERITA ACARA STOCK OPNAME',
            docNumber: `OPN-RPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
            docDate: opnameState.histDate || new Date().toISOString().slice(0, 10),
            status: `${hRows.length} Baris`,
            metaPairs: [
              { label: 'Filter Tanggal / Bulan / Tahun', value: opnameState.histDate || opnameState.histMonth || opnameState.histYear || 'Semua Periode' },
              { label: 'Gudang', value: warehouses.find((w) => w.id === opnameState.histWh)?.name || 'Semua Gudang' },
              { label: 'Total Selisih Item', value: `${hRows.filter((x) => Number(x.variance_qty) !== 0).length} item` },
              { label: 'Tanggal Cetak', value: new Date().toISOString().slice(0, 10) }
            ],
            columns: [
              { key: '__no', label: 'No', align: 'center', width: '40px' },
              { key: 'opname_date', label: 'Tanggal', width: '90px' },
              { key: 'item_code', label: 'Kode', width: '90px' },
              { key: 'item_name', label: 'Nama Barang / Alat' },
              { key: 'system_qty', label: 'Sistem', align: 'right', width: '60px' },
              { key: 'physical_qty', label: 'Fisik', align: 'right', width: '60px' },
              { key: 'variance_qty', label: 'Selisih', align: 'right', width: '60px' },
              { key: 'physical_condition', label: 'Kondisi', width: '75px' },
              { key: 'notes', label: 'Catatan' }
            ],
            rows: hRows,
            signatures: [{ role: 'Petugas Opname' }, { role: 'Kepala Gudang' }, { role: 'Disetujui Oleh (Manager)' }]
          });
        };
      }
    } else {
      const woRes = await apiRequest('/api/v1/operations/work-orders');
      const workOrders = woRes.data || [];
      renderInlineDataTable(dtRoot, {
        title: 'Workshop Work Orders',
        model: 'workshop_work_orders',
        columns: [
          { key: 'wo_number', label: 'No. WO', editable: false },
          { key: 'equipment_name', label: 'Alat / Unit' },
          { key: 'issue_description', label: 'Keluhan / Pekerjaan' },
          { key: 'technician_name', label: 'Teknisi' },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Cancelled'], render: (v) => `<span class="badge badge-info">${v || 'Open'}</span>` }
        ],
        rows: workOrders,
        searchPlaceholder: 'Cari Work Order...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/operations/work-orders', { method: 'POST', body: payload });
          await draw();
        }
      });
    }
  }

  await draw();
}
