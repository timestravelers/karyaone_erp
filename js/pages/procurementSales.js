import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';
import { escapeHtml, renderAutocompleteField, initAutocompletes, iconHtml, isActiveProject } from '../utils.js';
import { openPrintPreviewModal, formatIdr } from '../components/printPreviewModal.js';

function openProcurementDocModal({
  mode = 'PR', // 'PR' | 'PO'
  catalog = [],
  vendors = [],
  projects = [],
  prs = [],
  prefill = null,
  showMaterialPrice = false,
  onSubmitted
}) {
  const isPO = mode === 'PO';
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  const catalogOpts = catalog.map((c) => ({
    value: `${c.item_type}:${c.id}`,
    label: `${c.code} — ${c.name}`,
    sub: showMaterialPrice ? `${c.category_label} | Rp ${Number(c.unit_price || 0).toLocaleString('id-ID')}` : `${c.category_label}`,
    meta: c
  }));
  const vendorOpts = vendors.map((v) => ({ value: v.id, label: v.name, sub: v.code || '' }));
  const projectOpts = [{ value: '', label: '-- Umum / Non-Proyek --', sub: '' }, ...projects.map((p) => ({ value: p.id, label: p.name, sub: p.code || '' }))];

  let selectedPrId = prefill?.pr_id || '';
  let selectedPrNumber = prefill?.pr_number || '';
  let selectedVendorId = prefill?.vendor_id || '';
  let selectedProjectId = prefill?.project_id || '';
  let remarksText = prefill?.remarks || '';
  let vendorPrices = [];
  const approvedPrOpts = [{ value: '', label: '-- Buat PO Langsung (Tanpa PR) --', sub: '' }, ...prs.filter((p) => p.status === 'Approved').map((p) => ({
    value: p.id,
    label: `${p.pr_number}${p.project_name ? ` — ${p.project_name}` : ''}`,
    sub: `${(p.items || []).length} item · Est. Rp ${Number(p.total_estimated || 0).toLocaleString('id-ID')}`
  }))];

  function findMasterPrice(it) {
    const id = it.product_id || it.tool_id || it.consumable_id;
    const found = catalog.find((c) => c.item_type === it.item_type && id && c.id === id);
    return found ? Number(found.unit_price || 0) : 0;
  }

  function findVendorPrice(it) {
    if (!isPO || !selectedVendorId || !vendorPrices.length) return null;
    const id = it.product_id || it.tool_id || it.consumable_id;
    const itemType = it.item_type || 'product';
    if (id) {
      const byId = vendorPrices.find((vp) => vp.item_type === itemType && (vp.item_id === id || vp.item_key === String(id)));
      if (byId) return byId;
    }
    const descKey = `desc:${String(it.description || '').trim().toLowerCase()}`;
    return vendorPrices.find((vp) => vp.item_type === itemType && vp.item_key === descKey) || null;
  }

  async function loadVendorPrices(vendorId, applyToRows = true) {
    if (!isPO) return;
    if (!vendorId) {
      vendorPrices = [];
      if (applyToRows) {
        lineItems.forEach((it) => {
          if (it.priceSource === 'vendor_last') {
            it.price = it.masterPrice ?? findMasterPrice(it);
            it.priceSource = 'master';
          }
          it.lastPoInfo = null;
        });
        renderModal();
      }
      return;
    }
    try {
      const res = await apiRequest(`/api/v1/procurement/vendor-prices?vendor_id=${encodeURIComponent(vendorId)}`);
      vendorPrices = Array.isArray(res.data) ? res.data : [];
    } catch {
      vendorPrices = [];
    }
    if (applyToRows) {
      let appliedCount = 0;
      lineItems.forEach((it) => {
        const vp = findVendorPrice(it);
        it.lastPoInfo = vp;
        if (vp) {
          it.price = Number(vp.last_price || 0);
          it.priceSource = 'vendor_last';
          appliedCount += 1;
        } else if (it.priceSource === 'vendor_last') {
          it.price = it.masterPrice ?? findMasterPrice(it);
          it.priceSource = 'master';
        }
      });
      if (appliedCount > 0) {
        showToast(`Harga PO terakhir vendor diterapkan ke ${appliedCount} item`, 'info');
      }
      renderModal();
    }
  }

  let lineItems = (prefill && Array.isArray(prefill.items) && prefill.items.length)
    ? prefill.items.map((it) => {
        const mapped = {
          catalogKey: it.product_id ? `product:${it.product_id}` : (it.tool_id ? `tool:${it.tool_id}` : (it.consumable_id ? `consumable:${it.consumable_id}` : '')),
          item_type: it.item_type || 'product',
          product_id: it.product_id || null,
          tool_id: it.tool_id || null,
          consumable_id: it.consumable_id || null,
          description: it.description || '',
          quantity: Number(it.quantity || 1),
          uom_code: it.uom_code || 'PCS',
          price: Number(it.unit_price ?? it.estimated_price ?? 0),
          masterPrice: 0,
          priceSource: 'prefill',
          lastPoInfo: null
        };
        mapped.masterPrice = findMasterPrice(mapped);
        return mapped;
      })
    : [{ catalogKey: '', item_type: 'product', product_id: null, tool_id: null, consumable_id: null, description: '', quantity: 1, uom_code: 'PCS', price: 0, masterPrice: 0, priceSource: 'master', lastPoInfo: null }];

  function renderModal() {
    const total = lineItems.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.price || 0), 0);
    overlay.innerHTML = `
      <div class="modal-card" style="width:min(940px,96vw);max-height:90vh;">
        <div style="padding:12px 18px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
          <strong>${isPO ? (selectedPrNumber ? `Buat PO dari ${escapeHtml(selectedPrNumber)}` : 'Buat Purchase Order (PO)') : 'Buat Purchase Requisition (PR)'}</strong>
          <button type="button" class="btn btn-sm pm-close">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <div style="padding:16px 18px;overflow-y:auto;flex:1;">
          <div class="form-grid">
            ${isPO && !prefill?.pr_id && approvedPrOpts.length > 1 ? `
              <div class="form-group">
                <label>Tarik Data dari No. PR (Approved)</label>
                ${renderAutocompleteField({ key: 'source_pr_id', value: selectedPrId, options: approvedPrOpts, placeholder: 'Ketik No. PR (opsional)...', inputClass: 'pm-hdr-input' })}
              </div>
            ` : ''}
            ${isPO ? `
              <div class="form-group">
                <label>Vendor / Supplier (Ketik nama...)</label>
                ${renderAutocompleteField({ key: 'vendor_id', value: selectedVendorId, options: vendorOpts, placeholder: 'Ketik nama vendor...', inputClass: 'pm-hdr-input' })}
              </div>
            ` : ''}
            <div class="form-group">
              <label>Proyek (Ketik nama proyek...)</label>
              ${renderAutocompleteField({ key: 'project_id', value: selectedProjectId, options: projectOpts, placeholder: 'Ketik proyek (opsional)...', inputClass: 'pm-hdr-input' })}
            </div>
            <div class="form-group">
              <label>Catatan / Remarks</label>
              <input type="text" class="pm-remarks" value="${escapeHtml(remarksText)}" placeholder="Keperluan pembelian barang / tools / consumables..." />
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin:12px 0 8px;">
            <strong style="font-size:13px;">Daftar Item (Ketik nama Material, Tools/Equipment, atau Consumables)</strong>
            <span style="font-size:11.5px;color:var(--text-muted);">Tekan Enter pada baris terisi untuk baris baru</span>
          </div>

          <div class="table-wrap" style="overflow:visible;">
            <table class="erp-table">
              <thead>
                <tr>
                  <th style="min-width:240px;">Cari Barang / Tools / Consumables</th>
                  <th style="width:95px;">Tipe</th>
                  <th style="width:80px;">Qty</th>
                  <th style="width:130px;">${isPO ? 'Harga Satuan' : 'Estimasi Harga'}</th>
                  <th style="width:120px;">Subtotal</th>
                  <th style="width:45px;"></th>
                </tr>
              </thead>
              <tbody>
                ${lineItems.map((it, idx) => `
                  <tr data-lidx="${idx}" class="editing-row">
                    <td>
                      ${renderAutocompleteField({
                        key: `item_${idx}`,
                        value: it.catalogKey || it.description,
                        options: catalogOpts,
                        placeholder: 'Ketik nama material / alat / consumable...',
                        inputClass: 'pm-item-pick',
                        allowFreeText: true
                      })}
                    </td>
                    <td>
                      <span class="badge">${escapeHtml(it.item_type)}</span>
                    </td>
                    <td><input type="number" min="1" step="any" class="inline-input pm-qty" value="${it.quantity}" style="min-width:65px;" /></td>
                    <td>
                      <input type="number" min="0" step="any" class="inline-input pm-price" value="${it.price}" style="min-width:115px;" />
                      ${isPO && it.lastPoInfo ? `<div style="font-size:10.5px;color:#059669;margin-top:3px;line-height:1.25;">PO terakhir: <strong>Rp ${Number(it.lastPoInfo.last_price || 0).toLocaleString('id-ID')}</strong> (${escapeHtml(it.lastPoInfo.last_po_number || '-')})${it.masterPrice > 0 ? `<br><span style="color:var(--text-muted);">Master: Rp ${Number(it.masterPrice).toLocaleString('id-ID')}</span>` : ''}</div>` : (isPO && selectedVendorId && it.masterPrice > 0 ? `<div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;line-height:1.25;">Master: Rp ${Number(it.masterPrice).toLocaleString('id-ID')}</div>` : '')}
                    </td>
                    <td><strong>Rp ${(it.quantity * it.price).toLocaleString('id-ID')}</strong></td>
                    <td>${lineItems.length > 1 ? `<button type="button" class="btn btn-sm pm-del-line" title="Hapus Baris">${iconHtml('trash', 13)}</button>` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <div style="margin-top:6px;">
              <button type="button" class="btn btn-sm pm-add-line" title="Tambah Baris (Enter)" style="padding:3px 12px;font-weight:700;font-size:14px;">+</button>
            </div>
          </div>
        </div>
        <div style="padding:12px 18px;border-top:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-surface-2);">
          <div>
            <span style="color:var(--text-secondary);font-size:12px;">Total ${isPO ? 'Subtotal' : 'Estimasi'}:</span>
            <strong style="font-size:16px;margin-left:6px;">Rp ${total.toLocaleString('id-ID')}</strong>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-sm pm-close">Batal</button>
            <button type="button" class="btn btn-sm btn-primary pm-submit">${isPO ? 'Simpan Purchase Order' : 'Ajukan Purchase Requisition'}</button>
          </div>
        </div>
      </div>
    `;

    initAutocompletes(overlay, (opt, wrap) => {
      const hidden = wrap.querySelector('.ac-value-input');
      const key = hidden ? hidden.dataset.key : '';
      if (key === 'source_pr_id') {
        const pickedPr = prs.find((p) => p.id === opt.value);
        selectedPrId = pickedPr ? pickedPr.id : '';
        selectedPrNumber = pickedPr ? pickedPr.pr_number : '';
        if (pickedPr) {
          selectedProjectId = pickedPr.project_id || '';
          remarksText = pickedPr.remarks || `Dari ${pickedPr.pr_number}`;
          if (Array.isArray(pickedPr.items) && pickedPr.items.length) {
            lineItems = pickedPr.items.map((it) => {
              const mapped = {
                catalogKey: it.product_id ? `product:${it.product_id}` : (it.tool_id ? `tool:${it.tool_id}` : (it.consumable_id ? `consumable:${it.consumable_id}` : '')),
                item_type: it.item_type || 'product',
                product_id: it.product_id || null,
                tool_id: it.tool_id || null,
                consumable_id: it.consumable_id || null,
                description: it.description || '',
                quantity: Number(it.quantity || 1),
                uom_code: it.uom_code || 'PCS',
                price: Number(it.unit_price ?? it.estimated_price ?? 0),
                masterPrice: 0,
                priceSource: 'prefill',
                lastPoInfo: null
              };
              mapped.masterPrice = findMasterPrice(mapped);
              return mapped;
            });
          }
          if (selectedVendorId) loadVendorPrices(selectedVendorId, true);
          else renderModal();
        } else {
          renderModal();
        }
        return;
      }
      if (key === 'vendor_id') {
        selectedVendorId = opt.value || '';
        loadVendorPrices(selectedVendorId, true);
        return;
      }
      if (key === 'project_id') {
        selectedProjectId = opt.value || '';
        return;
      }
      const tr = wrap.closest('tr[data-lidx]');
      if (!tr) return;
      const idx = Number(tr.dataset.lidx);
      const found = catalogOpts.find((c) => c.value === opt.value);
      if (found && found.meta) {
        const m = found.meta;
        lineItems[idx].catalogKey = opt.value;
        lineItems[idx].item_type = m.item_type;
        lineItems[idx].product_id = m.item_type === 'product' || m.item_type === 'service' ? m.id : null;
        lineItems[idx].tool_id = m.item_type === 'tool' ? m.id : null;
        lineItems[idx].consumable_id = m.item_type === 'consumable' ? m.id : null;
        lineItems[idx].description = m.name;
        lineItems[idx].uom_code = m.uom_code || 'PCS';
        lineItems[idx].masterPrice = Number(m.unit_price || 0);
        const vp = findVendorPrice(lineItems[idx]);
        lineItems[idx].lastPoInfo = vp;
        if (vp) {
          lineItems[idx].price = Number(vp.last_price || 0);
          lineItems[idx].priceSource = 'vendor_last';
        } else {
          lineItems[idx].price = Number(m.unit_price || 0);
          lineItems[idx].priceSource = 'master';
        }
        renderModal();
      }
    });

    const remarksInp = overlay.querySelector('.pm-remarks');
    if (remarksInp) {
      remarksInp.addEventListener('input', () => { remarksText = remarksInp.value; });
    }

    overlay.querySelectorAll('.pm-close').forEach((b) => { b.onclick = () => overlay.remove(); });
    function addEmptyLine(focusNew = false) {
      lineItems.push({ catalogKey: '', item_type: 'product', product_id: null, tool_id: null, consumable_id: null, description: '', quantity: 1, uom_code: 'PCS', price: 0, masterPrice: 0, priceSource: 'master', lastPoInfo: null });
      renderModal();
      if (focusNew) {
        const lastInp = overlay.querySelector(`tr[data-lidx="${lineItems.length - 1}"] .ac-text-input`);
        if (lastInp) lastInp.focus();
      }
    }

    function isRowComplete(it) {
      return Boolean(it && String(it.description || '').trim() && Number(it.quantity || 0) > 0);
    }

    overlay.querySelector('.pm-add-line').onclick = () => addEmptyLine(true);

    overlay.querySelectorAll('tr[data-lidx]').forEach((tr) => {
      const idx = Number(tr.dataset.lidx);
      const textInp = tr.querySelector('.ac-text-input');
      const qtyInp = tr.querySelector('.pm-qty');
      const priceInp = tr.querySelector('.pm-price');

      if (textInp) {
        textInp.addEventListener('input', () => {
          lineItems[idx].description = textInp.value;
        });
      }
      qtyInp.onchange = (e) => { lineItems[idx].quantity = Number(e.target.value || 0); renderModal(); };
      priceInp.onchange = (e) => { lineItems[idx].price = Number(e.target.value || 0); lineItems[idx].priceSource = 'manual'; renderModal(); };

      tr.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        const acList = tr.querySelector('.ac-list');
        if (e.target === textInp && acList && acList.style.display !== 'none') return;
        e.preventDefault();
        if (textInp) lineItems[idx].description = textInp.value;
        lineItems[idx].quantity = Number(qtyInp.value || 0);
        lineItems[idx].price = Number(priceInp.value || 0);
        if (isRowComplete(lineItems[idx])) {
          if (idx === lineItems.length - 1) addEmptyLine(true);
          else {
            const nextInp = overlay.querySelector(`tr[data-lidx="${idx + 1}"] .ac-text-input`);
            if (nextInp) nextInp.focus();
          }
        } else if (lineItems.length > 1) {
          lineItems.splice(idx, 1);
          renderModal();
        }
      });

      tr.addEventListener('focusout', () => {
        setTimeout(() => {
          if (!document.body.contains(tr) || tr.contains(document.activeElement)) return;
          if (document.activeElement && document.activeElement.classList.contains('pm-add-line')) return;
          if (lineItems.length > 1 && lineItems[idx] && !isRowComplete(lineItems[idx])) {
            lineItems.splice(idx, 1);
            renderModal();
          }
        }, 160);
      });

      const del = tr.querySelector('.pm-del-line');
      if (del) del.onclick = () => { lineItems.splice(idx, 1); renderModal(); };
    });

    overlay.querySelector('.pm-submit').onclick = async () => {
      try {
        const projectId = overlay.querySelector('[data-key="project_id"]')?.value || null;
        const remarks = overlay.querySelector('.pm-remarks')?.value || '';
        const cleanItems = lineItems.filter((it) => it.description.trim());
        if (!cleanItems.length) return showToast('Minimal 1 item wajib diisi', 'error');

        if (isPO) {
          const vendorId = overlay.querySelector('[data-key="vendor_id"]')?.value;
          if (!vendorId) return showToast('Vendor wajib dipilih', 'error');
          const mappedItems = cleanItems.map((it) => ({
            item_type: it.item_type,
            product_id: it.product_id,
            tool_id: it.tool_id,
            consumable_id: it.consumable_id,
            description: it.description,
            quantity: it.quantity,
            uom_code: it.uom_code,
            unit_price: it.price
          }));
          if (selectedPrId) {
            await apiRequest(`/api/v1/procurement/prs/${encodeURIComponent(selectedPrId)}/convert-to-po`, {
              method: 'POST',
              body: { vendor_id: vendorId, remarks, items: mappedItems }
            });
          } else {
            await apiRequest('/api/v1/procurement/pos', {
              method: 'POST',
              body: { vendor_id: vendorId, project_id: projectId, remarks, items: mappedItems }
            });
          }
          showToast('Purchase Order berhasil dibuat', 'success');
        } else {
          await apiRequest('/api/v1/procurement/prs', {
            method: 'POST',
            body: {
              project_id: projectId,
              remarks,
              items: cleanItems.map((it) => ({
                item_type: it.item_type,
                product_id: it.product_id,
                tool_id: it.tool_id,
                consumable_id: it.consumable_id,
                description: it.description,
                quantity: it.quantity,
                uom_code: it.uom_code,
                estimated_price: it.price
              }))
            }
          });
          showToast('Purchase Requisition berhasil diajukan', 'success');
        }
        overlay.remove();
        if (onSubmitted) await onSubmitted();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  document.body.appendChild(overlay);
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  renderModal();
  if (isPO && selectedVendorId) {
    loadVendorPrices(selectedVendorId, true);
  }
}

function openGrnModal({ po, warehouses, onReceived }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const whOpts = warehouses.map((w) => ({ value: w.id, label: w.name, sub: w.code || '' }));
  const poItems = Array.isArray(po.items) ? po.items : [];

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(620px,95vw);">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);font-weight:700;">
        Terima Barang (GRN) — ${escapeHtml(po.po_number)}
      </div>
      <div style="padding:16px;max-height:76vh;overflow-y:auto;">
        <p style="margin:0 0 10px;font-size:12.5px;color:var(--text-secondary);">
          Produk akan masuk ke <strong>Stock Ledger</strong>, <strong>Consumable</strong> otomatis menambah stok gudang, dan <strong>Tool/Equipment</strong> otomatis terdaftar sebagai aset alat (per unit).
        </p>
        ${poItems.length ? `
          <div class="table-wrap" style="margin-bottom:12px;max-height:190px;overflow-y:auto;">
            <table class="erp-table" style="font-size:12px;">
              <thead><tr><th>Tipe</th><th>Deskripsi Barang / Alat / Consumable</th><th style="text-align:right;">Qty</th><th>Satuan</th></tr></thead>
              <tbody>
                ${poItems.map((it) => `
                  <tr>
                    <td><span class="badge badge-info">${escapeHtml(String(it.item_type || 'product').toUpperCase())}</span></td>
                    <td>${escapeHtml(it.description || '-')}</td>
                    <td style="text-align:right;font-weight:600;">${Number(it.quantity || 0)}</td>
                    <td>${escapeHtml(it.uom || it.uom_code || 'PCS')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
        <div class="form-group">
          <label>Gudang Tujuan (Ketik nama gudang...)</label>
          ${renderAutocompleteField({ key: 'warehouse_id', value: warehouses[0]?.id || '', options: whOpts, placeholder: 'Ketik gudang tujuan...', inputClass: 'grn-wh' })}
        </div>
        <div class="form-group">
          <label>Catatan Penerimaan</label>
          <input type="text" class="grn-notes" value="Penerimaan ${escapeHtml(po.po_number)}" />
        </div>
      </div>
      <div style="padding:10px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-sm grn-cancel">Batal</button>
        <button type="button" class="btn btn-sm btn-success grn-submit">${iconHtml('check', 13)} Konfirmasi Terima (GRN)</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelector('.grn-cancel').onclick = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('.grn-submit').onclick = async () => {
    const whId = overlay.querySelector('[data-key="warehouse_id"]')?.value;
    if (!whId) return showToast('Gudang tujuan wajib dipilih', 'error');
    try {
      const res = await apiRequest(`/api/v1/procurement/pos/${encodeURIComponent(po.id)}/receive-grn`, {
        method: 'POST',
        body: { warehouse_id: whId, notes: overlay.querySelector('.grn-notes').value }
      });
      showToast(`GRN ${res.data.grnNumber} berhasil diposting`, 'success');
      overlay.remove();
      if (onReceived) await onReceived();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function openRfqModal({ prs = [], onSubmitted }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const prOpts = [{ value: '', label: '-- Tanpa Referensi PR --', sub: '' }, ...prs.map((p) => ({
    value: p.id,
    label: `${p.pr_number}${p.project_name ? ` — ${p.project_name}` : ''}`,
    sub: `${p.status || 'Draft'} · Est. Rp ${Number(p.total_estimated || 0).toLocaleString('id-ID')}`
  }))];

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(520px,95vw);">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong>Buat Request for Quotation (RFQ)</strong>
        <button type="button" class="btn btn-sm rfq-cancel">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      <div style="padding:16px;">
        <div class="form-group">
          <label>Referensi No. PR (Ketik No. PR...)</label>
          ${renderAutocompleteField({ key: 'rfq_pr_id', value: prs[0]?.id || '', options: prOpts, placeholder: 'Ketik No. PR (opsional)...', inputClass: 'rfq-pr-inp' })}
        </div>
        <div class="form-group">
          <label>Judul / Keterangan RFQ</label>
          <input type="text" class="rfq-notes" value="Pengadaan Material Proyek" placeholder="Contoh: Pengadaan Pipa &amp; Fitting Proyek A" />
        </div>
      </div>
      <div style="padding:10px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-sm rfq-cancel">Batal</button>
        <button type="button" class="btn btn-sm btn-primary rfq-submit">${iconHtml('check', 13)} Buat RFQ</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelectorAll('.rfq-cancel').forEach((b) => { b.onclick = () => overlay.remove(); });
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('.rfq-submit').onclick = async () => {
    const notes = overlay.querySelector('.rfq-notes').value.trim();
    if (!notes) return showToast('Judul / Keterangan RFQ wajib diisi', 'error');
    const prId = overlay.querySelector('[data-key="rfq_pr_id"]')?.value || null;
    try {
      await apiRequest('/api/v1/procurement/rfqs', { method: 'POST', body: { pr_id: prId, notes } });
      showToast('RFQ berhasil dibuat', 'success');
      overlay.remove();
      if (onSubmitted) await onSubmitted();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function openQuotationModal({ rfq, vendors = [], onSubmitted }) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const vendorOpts = vendors.map((v) => ({ value: v.id, label: v.name, sub: v.code || '' }));

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(540px,95vw);">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong>Input Quotation Vendor — ${escapeHtml(rfq.rfq_number)}</strong>
        <button type="button" class="btn btn-sm qt-cancel">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      <div style="padding:16px;">
        <div class="form-group">
          <label>Vendor / Supplier (Ketik nama...)</label>
          ${renderAutocompleteField({ key: 'qt_vendor_id', value: vendors[0]?.id || '', options: vendorOpts, placeholder: 'Ketik nama vendor...', inputClass: 'qt-vendor-inp' })}
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>No. Quotation Vendor</label>
            <input type="text" class="qt-num" value="QT-${Date.now().toString().slice(-4)}" />
          </div>
          <div class="form-group">
            <label>Total Penawaran (Rp)</label>
            <input type="number" min="1" step="any" class="qt-total" value="10000000" />
          </div>
          <div class="form-group">
            <label>Lead Time Pengiriman (Hari)</label>
            <input type="number" min="1" class="qt-lead" value="5" />
          </div>
        </div>
        <div class="form-group">
          <label>Catatan Penawaran</label>
          <input type="text" class="qt-notes" placeholder="Garansi, syarat pembayaran, dll..." />
        </div>
      </div>
      <div style="padding:10px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-sm qt-cancel">Batal</button>
        <button type="button" class="btn btn-sm btn-primary qt-submit">${iconHtml('check', 13)} Simpan Quotation</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelectorAll('.qt-cancel').forEach((b) => { b.onclick = () => overlay.remove(); });
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('.qt-submit').onclick = async () => {
    const vendorId = overlay.querySelector('[data-key="qt_vendor_id"]')?.value;
    if (!vendorId) return showToast('Vendor wajib dipilih', 'error');
    const total = Number(overlay.querySelector('.qt-total').value || 0);
    if (total <= 0) return showToast('Total penawaran harus > 0', 'error');
    const lead = Number(overlay.querySelector('.qt-lead').value || 5);
    const quoteNum = overlay.querySelector('.qt-num').value.trim() || `QT-${Date.now().toString().slice(-4)}`;
    const notes = overlay.querySelector('.qt-notes').value.trim();
    const vendor = vendors.find((v) => v.id === vendorId);
    try {
      await apiRequest(`/api/v1/procurement/rfqs/${encodeURIComponent(rfq.id)}/quotations`, {
        method: 'POST',
        body: { vendor_id: vendorId, quote_number: quoteNum, total_amount: total, lead_time_days: lead, notes: notes || `Penawaran ${vendor?.name || ''}` }
      });
      showToast('Quotation vendor ditambahkan', 'success');
      overlay.remove();
      if (onSubmitted) await onSubmitted();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function openGrnLookupModal({ pos = [], warehouses = [], onReceived }) {
  const readyPos = pos.filter((p) => p.status === 'Approved');
  if (!readyPos.length) {
    return showToast('Belum ada PO berstatus Approved yang siap diterima (GRN)', 'info');
  }
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const poOpts = readyPos.map((p) => ({
    value: p.id,
    label: `${p.po_number} — ${p.vendor_name || '-'}`,
    sub: `Rp ${Number(p.grand_total || 0).toLocaleString('id-ID')} · ${(p.items || []).length} item`
  }));

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(520px,95vw);">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong>Pilih No. PO untuk Penerimaan Barang (GRN)</strong>
        <button type="button" class="btn btn-sm grnl-cancel">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      <div style="padding:16px;">
        <div class="form-group">
          <label>Cari No. PO (Status Approved)</label>
          ${renderAutocompleteField({ key: 'grn_po_id', value: readyPos[0].id, options: poOpts, placeholder: 'Ketik No. PO atau nama vendor...', inputClass: 'grnl-po-inp' })}
        </div>
      </div>
      <div style="padding:10px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-sm grnl-cancel">Batal</button>
        <button type="button" class="btn btn-sm btn-primary grnl-next">Lanjut ke Form GRN &rarr;</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelectorAll('.grnl-cancel').forEach((b) => { b.onclick = () => overlay.remove(); });
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('.grnl-next').onclick = () => {
    const poId = overlay.querySelector('[data-key="grn_po_id"]')?.value;
    const picked = readyPos.find((p) => p.id === poId);
    if (!picked) return showToast('Pilih No. PO terlebih dahulu', 'error');
    overlay.remove();
    openGrnModal({ po: picked, warehouses, onReceived });
  };
}

function openPurchaseReturnModal({ pos = [], warehouses = [], onSubmitted }) {
  const eligiblePos = pos.filter((p) => ['Approved', 'Completed'].includes(p.status));
  if (!eligiblePos.length) {
    return showToast('Belum ada PO (Approved / Completed) untuk diretur', 'info');
  }
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  const poOpts = eligiblePos.map((p) => ({
    value: p.id,
    label: `${p.po_number} — ${p.vendor_name || '-'}`,
    sub: `${p.po_date || ''} · Rp ${Number(p.grand_total || 0).toLocaleString('id-ID')}`
  }));
  const whOpts = warehouses.map((w) => ({ value: w.id, label: w.name, sub: w.code || '' }));

  let selectedPoId = eligiblePos[0].id;
  let selectedWhId = warehouses[0]?.id || '';
  let reasonText = 'Barang rusak / tidak sesuai spesifikasi';
  let checkItems = [];

  function syncPoItems() {
    const po = eligiblePos.find((p) => p.id === selectedPoId);
    checkItems = (po && Array.isArray(po.items) ? po.items : []).map((it) => ({
      checked: false,
      item_type: it.item_type || 'product',
      product_id: it.product_id || null,
      tool_id: it.tool_id || null,
      consumable_id: it.consumable_id || null,
      description: it.description || '',
      po_qty: Number(it.quantity || 1),
      return_qty: Number(it.quantity || 1),
      unit_price: Number(it.unit_price || 0),
      uom_code: it.uom_code || it.uom || 'PCS'
    }));
  }
  syncPoItems();

  function renderModal() {
    const po = eligiblePos.find((p) => p.id === selectedPoId);
    const totalRetur = checkItems.filter((it) => it.checked).reduce((s, it) => s + Number(it.return_qty || 0) * Number(it.unit_price || 0), 0);
    overlay.innerHTML = `
      <div class="modal-card" style="width:min(860px,96vw);max-height:90vh;">
        <div style="padding:12px 18px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
          <strong>Buat Purchase Return (Lookup No. PO)</strong>
          <button type="button" class="btn btn-sm pret-cancel">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <div style="padding:16px 18px;overflow-y:auto;flex:1;">
          <div class="form-grid">
            <div class="form-group">
              <label>Cari No. PO (Approved / Completed)</label>
              ${renderAutocompleteField({ key: 'pret_po_id', value: selectedPoId, options: poOpts, placeholder: 'Ketik No. PO atau nama vendor...', inputClass: 'pret-po-inp' })}
            </div>
            <div class="form-group">
              <label>Vendor</label>
              <input type="text" value="${escapeHtml(po?.vendor_name || '-')}" readonly style="background:var(--bg-muted);" />
            </div>
            <div class="form-group">
              <label>Gudang Asal Retur</label>
              ${renderAutocompleteField({ key: 'pret_wh_id', value: selectedWhId, options: whOpts, placeholder: 'Pilih gudang...', inputClass: 'pret-wh-inp' })}
            </div>
          </div>
          <div class="form-group">
            <label>Alasan Retur</label>
            <input type="text" class="pret-reason" value="${escapeHtml(reasonText)}" placeholder="Contoh: Barang cacat produksi / tidak sesuai spesifikasi..." />
          </div>

          <div style="margin:10px 0 6px;display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:13px;">Ceklis Barang yang Diretur dari ${escapeHtml(po?.po_number || '-')}</strong>
            <span style="font-size:11.5px;color:var(--text-muted);">Centang barang &amp; tentukan qty retur</span>
          </div>
          <div class="table-wrap">
            <table class="erp-table" style="font-size:12.5px;">
              <thead>
                <tr>
                  <th style="width:40px;text-align:center;">Pilih</th>
                  <th>Deskripsi Barang</th>
                  <th style="width:90px;">Tipe</th>
                  <th style="width:80px;text-align:right;">Qty PO</th>
                  <th style="width:100px;">Qty Retur</th>
                  <th style="width:120px;text-align:right;">Harga Satuan</th>
                  <th style="width:125px;text-align:right;">Subtotal Retur</th>
                </tr>
              </thead>
              <tbody>
                ${checkItems.length ? checkItems.map((it, idx) => `
                  <tr data-ridx="${idx}">
                    <td style="text-align:center;"><input type="checkbox" class="pret-chk" ${it.checked ? 'checked' : ''} /></td>
                    <td>${escapeHtml(it.description)}</td>
                    <td><span class="badge badge-info">${escapeHtml(it.item_type)}</span></td>
                    <td style="text-align:right;">${it.po_qty} ${escapeHtml(it.uom_code)}</td>
                    <td><input type="number" min="0.01" max="${it.po_qty}" step="any" class="inline-input pret-qty" value="${it.return_qty}" ${it.checked ? '' : 'disabled'} style="width:80px;" /></td>
                    <td style="text-align:right;">Rp ${Number(it.unit_price || 0).toLocaleString('id-ID')}</td>
                    <td style="text-align:right;"><strong>Rp ${(it.checked ? it.return_qty * it.unit_price : 0).toLocaleString('id-ID')}</strong></td>
                  </tr>
                `).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">PO ini tidak memiliki item</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div style="padding:12px 18px;border-top:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-surface-2);">
          <div>
            <span style="font-size:12px;color:var(--text-secondary);">Total Nilai Retur:</span>
            <strong style="font-size:16px;margin-left:6px;">Rp ${totalRetur.toLocaleString('id-ID')}</strong>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-sm pret-cancel">Batal</button>
            <button type="button" class="btn btn-sm btn-primary pret-submit">${iconHtml('check', 13)} Proses Purchase Return</button>
          </div>
        </div>
      </div>
    `;

    initAutocompletes(overlay, (opt, wrap) => {
      const hidden = wrap.querySelector('.ac-value-input');
      const k = hidden ? hidden.dataset.key : '';
      if (k === 'pret_po_id') {
        selectedPoId = opt.value;
        syncPoItems();
        renderModal();
      } else if (k === 'pret_wh_id') {
        selectedWhId = opt.value;
      }
    });

    overlay.querySelectorAll('.pret-cancel').forEach((b) => { b.onclick = () => overlay.remove(); });
    const reasonInp = overlay.querySelector('.pret-reason');
    if (reasonInp) reasonInp.addEventListener('input', () => { reasonText = reasonInp.value; });

    overlay.querySelectorAll('tr[data-ridx]').forEach((tr) => {
      const idx = Number(tr.dataset.ridx);
      const chk = tr.querySelector('.pret-chk');
      const qtyInp = tr.querySelector('.pret-qty');
      if (chk) {
        chk.onchange = () => {
          checkItems[idx].checked = chk.checked;
          renderModal();
        };
      }
      if (qtyInp) {
        qtyInp.onchange = () => {
          const val = Math.min(checkItems[idx].po_qty, Math.max(0.01, Number(qtyInp.value || 1)));
          checkItems[idx].return_qty = val;
          renderModal();
        };
      }
    });

    overlay.querySelector('.pret-submit').onclick = async () => {
      const picked = checkItems.filter((it) => it.checked && Number(it.return_qty) > 0);
      if (!picked.length) return showToast('Centang minimal 1 barang yang diretur', 'error');
      const poNow = eligiblePos.find((p) => p.id === selectedPoId);
      try {
        await apiRequest('/api/v1/procurement/returns', {
          method: 'POST',
          body: {
            partner_name: poNow?.vendor_name || 'Vendor',
            reference_number: poNow?.po_number || '',
            warehouse_id: selectedWhId || null,
            reason: reasonText,
            items: picked.map((it) => ({
              item_type: it.item_type,
              product_id: it.product_id,
              tool_id: it.tool_id,
              consumable_id: it.consumable_id,
              item_name: it.description,
              qty: Number(it.return_qty),
              unit_price: Number(it.unit_price),
              amount: Number(it.return_qty) * Number(it.unit_price)
            }))
          }
        });
        showToast(`Purchase Return untuk ${poNow?.po_number || ''} berhasil diproses`, 'success');
        overlay.remove();
        if (onSubmitted) await onSubmitted();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  document.body.appendChild(overlay);
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  renderModal();
}

export async function renderProcurementPage(container, { erpConfig } = {}) {
  const showMaterialPrice = Boolean(erpConfig && erpConfig.show_material_price);
  let activeTab = 'pr';

  async function draw() {
    const [prsRes, rfqRes, posRes, grnRes, retRes, projRes, vendRes, catRes, whRes] = await Promise.all([
      apiRequest('/api/v1/procurement/prs'),
      apiRequest('/api/v1/procurement/rfqs'),
      apiRequest('/api/v1/procurement/pos'),
      apiRequest('/api/v1/procurement/grns'),
      apiRequest('/api/v1/procurement/returns'),
      apiRequest('/api/v1/master-data/projects'),
      apiRequest('/api/v1/master-data/vendors'),
      apiRequest('/api/v1/procurement/catalog'),
      apiRequest('/api/v1/master-data/warehouses')
    ]);
    const prs = prsRes.data || [];
    const rfqs = rfqRes.data || [];
    const pos = posRes.data || [];
    const grns = grnRes.data || [];
    const pReturns = retRes.data || [];
    const projects = (projRes.data || []).filter(isActiveProject);
    const vendors = vendRes.data || [];
    const catalog = catRes.data || [];
    const warehouses = whRes.data || [];

    container.innerHTML = `
      <div class="card">
        <div class="pipeline-bar">
          <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">One-Flow Procurement:</span>
          <button class="pipeline-step ${activeTab === 'pr' ? 'active' : ''}" data-ptab="pr">1. PR Permintaan (${prs.length})</button>
          <span class="pipeline-arrow">&rarr;</span>
          <button class="pipeline-step ${activeTab === 'rfq' ? 'active' : ''}" data-ptab="rfq">2. RFQ &amp; Perbandingan (${rfqs.length})</button>
          <span class="pipeline-arrow">&rarr;</span>
          <button class="pipeline-step ${activeTab === 'po' ? 'active' : ''}" data-ptab="po">3. PO Pembelian Vendor (${pos.length})</button>
          <span class="pipeline-arrow">&rarr;</span>
          <button class="pipeline-step ${activeTab === 'grn' ? 'active' : ''}" data-ptab="grn">4. GRN (${grns.length})</button>
          <span class="pipeline-arrow">&rarr;</span>
          <button class="pipeline-step ${activeTab === 'pret' ? 'active' : ''}" data-ptab="pret">5. Purchase Return (${pReturns.length})</button>
        </div>
        <div id="proc-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-ptab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.ptab; draw(); };
    });

    const dtRoot = container.querySelector('#proc-dt-root');
    if (activeTab === 'pr') {
      renderInlineDataTable(dtRoot, {
        title: 'Purchase Requisition (PR)',
        model: 'purchase_requisitions',
        extraButtons: [
          {
            label: '+ Buat PR (Barang / Tools / Consumables)',
            onClick: () => openProcurementDocModal({
              mode: 'PR',
              showMaterialPrice,
              catalog,
              vendors,
              projects,
              onSubmitted: draw
            })
          }
        ],
        columns: [
          { key: 'pr_number', label: 'No. PR', editable: false },
          { key: 'pr_date', label: 'Tanggal', type: 'date' },
          { key: 'project_id', label: 'Proyek', type: 'select', options: [{ value: '', label: '-- Umum --' }, ...projects.map((p) => ({ value: p.id, label: p.name }))], render: (v, r) => escapeHtml(r.project_name || '-') },
          { key: 'total_estimated', label: 'Estimasi (Rp)', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Converted', 'Cancelled'], render: (v) => {
            const cls = v === 'Approved' || v === 'Converted' ? 'badge-success' : (v === 'Rejected' ? 'badge-danger' : 'badge-info');
            return `<span class="badge ${cls}">${escapeHtml(v || 'Draft')}</span>`;
          } }
        ],
        rows: prs,
        searchPlaceholder: 'Cari PR...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              const items = (row.items || []).map((it) => ({
                item_type: String(it.item_type || 'product').toUpperCase(),
                description: it.description || '-',
                quantity: Number(it.quantity || 0),
                uom: it.uom || 'pcs',
                unit_price: Number(it.estimated_price || it.unit_price || 0),
                subtotal: Number(it.quantity || 0) * Number(it.estimated_price || it.unit_price || 0)
              }));
              openPrintPreviewModal({
                title: 'Purchase Requisition (PR)',
                docType: 'PURCHASE REQUISITION',
                docNumber: row.pr_number,
                docDate: row.pr_date || row.created_at,
                status: row.status || 'Draft',
                metaPairs: [
                  { label: 'No. PR', value: row.pr_number },
                  { label: 'Proyek', value: row.project_name || 'Umum' },
                  { label: 'Tanggal Dibutuhkan', value: row.required_date || '-' },
                  { label: 'Status', value: row.status || 'Draft' }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'item_type', label: 'Tipe', width: '90px' },
                  { key: 'description', label: 'Deskripsi Barang / Tools / Consumable' },
                  { key: 'quantity', label: 'Qty', align: 'right', width: '65px' },
                  { key: 'uom', label: 'Satuan', align: 'center', width: '70px' },
                  { key: 'unit_price', label: 'Est. Harga', align: 'right', format: (v) => formatIdr(v) },
                  { key: 'subtotal', label: 'Subtotal', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: items,
                summaryPairs: [
                  { label: 'Total Estimasi PR', value: formatIdr(row.total_estimated || items.reduce((a, b) => a + b.subtotal, 0)), highlight: true }
                ],
                notes: row.remarks || '',
                signatures: [
                  { role: 'Pemohon (Requestor)' },
                  { role: 'Diperiksa Oleh' },
                  { role: 'Disetujui Oleh (Manager)' }
                ]
              });
            }
          },
          {
            label: 'Approve',
            icon: 'check',
            className: 'btn-primary',
            visible: (row) => !['Approved', 'Converted', 'Rejected'].includes(row.status),
            onClick: async (row) => {
              try {
                await apiRequest(`/api/v1/procurement/prs/${row.id}/approve`, { method: 'POST', body: {} });
                showToast('PR Disetujui — siap dibuatkan PO', 'success');
                await draw();
              } catch (err) {
                showToast(err.message, 'error');
              }
            }
          },
          {
            label: 'Buat PO',
            icon: 'next',
            className: 'btn-success',
            visible: (row) => row.status === 'Approved',
            onClick: (row) => {
              if (row.status !== 'Approved') {
                return showToast('Approve PR terlebih dahulu sebelum membuat PO', 'error');
              }
              openProcurementDocModal({
                mode: 'PO',
                showMaterialPrice,
                catalog,
                vendors,
                projects,
                prefill: { pr_id: row.id, pr_number: row.pr_number, project_id: row.project_id, remarks: row.remarks, items: row.items },
                onSubmitted: async () => { activeTab = 'po'; await draw(); }
              });
            }
          }
        ]
      });
    } else if (activeTab === 'rfq') {
      dtRoot.innerHTML = `
        <div class="toolbar">
          <h3 style="margin:0;font-size:16px;">RFQ &amp; Perbandingan Quotation Vendor</h3>
          <button class="btn btn-primary btn-sm" id="btn-new-rfq">+ Buat RFQ Baru</button>
        </div>
        ${rfqs.length ? rfqs.map((r) => {
          const quotes = r.quotations || [];
          const minPrice = quotes.length ? Math.min(...quotes.map((q) => Number(q.total_amount || 0))) : 0;
          return `
            <div class="card" style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                <div><strong>${escapeHtml(r.rfq_number)}</strong> &bull; <span class="badge badge-info">${escapeHtml(r.status || 'Open')}</span> &bull; <span style="font-size:12px;color:var(--text-secondary);">${escapeHtml(r.notes || 'Permintaan Penawaran Vendor')}</span></div>
                <button class="btn btn-sm btn-primary btn-add-quote" data-rfqid="${escapeHtml(r.id)}">+ Input Quotation Vendor</button>
              </div>
              <div class="table-wrap">
                <table class="erp-table">
                  <thead><tr><th>Vendor</th><th>No. Quote</th><th>Total Penawaran</th><th>Lead Time</th><th>Catatan</th><th>Aksi</th></tr></thead>
                  <tbody>
                    ${quotes.length ? quotes.map((q) => `
                      <tr>
                        <td><strong>${escapeHtml(q.vendor_name)}</strong> ${Number(q.total_amount) === minPrice ? '<span class="badge badge-success">Termurah</span>' : ''}</td>
                        <td>${escapeHtml(q.quote_number || '-')}</td>
                        <td>Rp ${Number(q.total_amount || 0).toLocaleString('id-ID')}</td>
                        <td>${Number(q.lead_time_days || 7)} hari</td>
                        <td>${escapeHtml(q.notes || '-')}</td>
                        <td>${q.is_selected ? '<span class="badge badge-success">Terpilih (PO)</span>' : `<button class="btn btn-sm btn-success btn-select-quote" data-rfqid="${escapeHtml(r.id)}" data-qid="${escapeHtml(q.id)}">Pilih &amp; Buat PO</button>`}</td>
                      </tr>
                    `).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">Belum ada quotation vendor</td></tr>'}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        }).join('') : '<div style="padding:18px;text-align:center;color:var(--text-muted);">Belum ada RFQ. Klik + Buat RFQ Baru untuk memulai perbandingan harga vendor.</div>'}
      `;
      dtRoot.querySelector('#btn-new-rfq').onclick = () => {
        openRfqModal({ prs, onSubmitted: draw });
      };
      dtRoot.querySelectorAll('.btn-add-quote').forEach((b) => {
        b.onclick = () => {
          if (!vendors.length) return showToast('Buat master vendor terlebih dahulu', 'error');
          const rfq = rfqs.find((x) => x.id === b.dataset.rfqid);
          if (rfq) openQuotationModal({ rfq, vendors, onSubmitted: draw });
        };
      });
      dtRoot.querySelectorAll('.btn-select-quote').forEach((b) => {
        b.onclick = async () => {
          await apiRequest(`/api/v1/procurement/rfqs/${b.dataset.rfqid}/select/${b.dataset.qid}`, { method: 'POST', body: {} });
          showToast('Vendor pemenang dipilih dan Purchase Order dibuat', 'success');
          activeTab = 'po';
          await draw();
        };
      });
    } else if (activeTab === 'grn') {
      const readyPos = pos.filter((p) => p.status === 'Approved');
      dtRoot.innerHTML = `
        <div class="toolbar">
          <h3 style="margin:0;font-size:16px;">Goods Receipt Note (GRN — Penerimaan Barang PO)</h3>
          <button class="btn btn-primary btn-sm" id="btn-grn-lookup">+ Terima Barang (Lookup No. PO)</button>
        </div>
        ${readyPos.length ? `
          <div style="margin-bottom:14px;">
            <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;color:var(--text-secondary);">PO Siap Diterima (Status Approved):</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${readyPos.map((p) => `
                <button type="button" class="btn btn-sm btn-success btn-grn-quick" data-poid="${escapeHtml(p.id)}">
                  ${iconHtml('products', 13)} Terima ${escapeHtml(p.po_number)} (${escapeHtml(p.vendor_name || '-')})
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
        <div id="grn-history-table"></div>
      `;
      dtRoot.querySelector('#btn-grn-lookup').onclick = () => openGrnLookupModal({ pos, warehouses, onReceived: draw });
      dtRoot.querySelectorAll('.btn-grn-quick').forEach((b) => {
        b.onclick = () => {
          const picked = pos.find((x) => x.id === b.dataset.poid);
          if (picked) openGrnModal({ po: picked, warehouses, onReceived: draw });
        };
      });
      renderInlineDataTable(dtRoot.querySelector('#grn-history-table'), {
        title: 'Riwayat Penerimaan Barang (GRN)',
        model: 'inventory_transactions',
        columns: [
          { key: 'tx_number', label: 'No. GRN', editable: false },
          { key: 'tx_date', label: 'Tanggal', editable: false },
          { key: 'po_number', label: 'No. PO', editable: false, render: (v) => escapeHtml(v || '-') },
          { key: 'vendor_name', label: 'Vendor', editable: false, render: (v) => escapeHtml(v || '-') },
          { key: 'warehouse_name', label: 'Gudang Tujuan', editable: false, render: (v) => escapeHtml(v || '-') },
          { key: 'notes', label: 'Catatan', editable: false }
        ],
        rows: grns,
        searchPlaceholder: 'Cari No. GRN / No. PO...'
      });
    } else if (activeTab === 'pret') {
      renderInlineDataTable(dtRoot, {
        title: 'Purchase Return (Retur Pembelian ke Vendor)',
        model: 'trade_returns',
        extraButtons: [
          {
            label: '+ Buat Purchase Return (Lookup No. PO)',
            onClick: () => openPurchaseReturnModal({ pos, warehouses, onSubmitted: draw })
          }
        ],
        columns: [
          { key: 'return_number', label: 'No. Retur', editable: false },
          { key: 'reference_number', label: 'No. PO', editable: false, render: (v) => escapeHtml(v || '-') },
          { key: 'partner_name', label: 'Vendor' },
          { key: 'item_name', label: 'Barang' },
          { key: 'qty', label: 'Qty', type: 'number' },
          { key: 'amount', label: 'Nilai Retur', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'reason', label: 'Alasan' }
        ],
        rows: pReturns,
        searchPlaceholder: 'Cari No. Retur / No. PO / Vendor...'
      });
    } else {
      renderInlineDataTable(dtRoot, {
        title: 'Purchase Order (PO)',
        model: 'purchase_orders',
        extraButtons: [
          {
            label: '+ Buat PO Langsung',
            onClick: () => openProcurementDocModal({
              mode: 'PO',
              showMaterialPrice,
              catalog,
              vendors,
              projects,
              prs,
              onSubmitted: draw
            })
          }
        ],
        columns: [
          { key: 'po_number', label: 'No. PO', editable: false },
          { key: 'po_date', label: 'Tanggal', type: 'date' },
          { key: 'vendor_id', label: 'Vendor', type: 'select', options: vendors.map((v) => ({ value: v.id, label: v.name })), render: (v, r) => escapeHtml(r.vendor_name || '-') },
          { key: 'project_id', label: 'Proyek', type: 'select', options: [{ value: '', label: '-- Umum --' }, ...projects.map((p) => ({ value: p.id, label: p.name }))], render: (v, r) => escapeHtml(r.project_name || '-') },
          { key: 'grand_total', label: 'Grand Total', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Completed', 'Cancelled'], render: (v) => {
            const cls = v === 'Completed' || v === 'Approved' ? 'badge-success' : (v === 'Rejected' ? 'badge-danger' : 'badge-info');
            return `<span class="badge ${cls}">${escapeHtml(v || 'Draft')}</span>`;
          } }
        ],
        rows: pos,
        searchPlaceholder: 'Cari PO...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              const items = (row.items || []).map((it) => ({
                item_type: String(it.item_type || 'product').toUpperCase(),
                description: it.description || '-',
                quantity: Number(it.quantity || 0),
                uom: it.uom || 'pcs',
                unit_price: Number(it.unit_price || 0),
                total: Number(it.total || (Number(it.quantity || 0) * Number(it.unit_price || 0)))
              }));
              const sub = Number(row.subtotal || items.reduce((a, b) => a + b.total, 0));
              const tax = Number(row.tax_amount || 0);
              const grand = Number(row.grand_total || (sub + tax));
              openPrintPreviewModal({
                title: 'Purchase Order (PO)',
                docType: 'PURCHASE ORDER',
                docNumber: row.po_number,
                docDate: row.po_date || row.created_at,
                status: row.status || 'Draft',
                metaPairs: [
                  { label: 'No. PO', value: row.po_number },
                  { label: 'Vendor / Supplier', value: row.vendor_name || '-' },
                  { label: 'Proyek', value: row.project_name || 'Umum' },
                  { label: 'Syarat Pembayaran', value: row.payment_terms || 'NET 30' }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'item_type', label: 'Tipe', width: '90px' },
                  { key: 'description', label: 'Deskripsi Barang / Tools / Consumable' },
                  { key: 'quantity', label: 'Qty', align: 'right', width: '65px' },
                  { key: 'uom', label: 'Satuan', align: 'center', width: '70px' },
                  { key: 'unit_price', label: 'Harga Satuan', align: 'right', format: (v) => formatIdr(v) },
                  { key: 'total', label: 'Total', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: items,
                summaryPairs: [
                  { label: 'Subtotal', value: formatIdr(sub) },
                  { label: 'PPN / Pajak', value: formatIdr(tax) },
                  { label: 'Grand Total', value: formatIdr(grand), highlight: true }
                ],
                notes: row.remarks || 'Mohon cantumkan No. PO pada Surat Jalan dan Invoice penagihan.',
                signatures: [
                  { role: 'Purchasing' },
                  { role: 'Disetujui Oleh' },
                  { role: 'Konfirmasi Vendor' }
                ]
              });
            }
          },
          {
            label: 'Approve',
            icon: 'check',
            className: 'btn-primary',
            visible: (row) => !['Approved', 'Completed', 'Rejected'].includes(row.status),
            onClick: async (row) => {
              try {
                await apiRequest(`/api/v1/procurement/pos/${row.id}/approve`, { method: 'POST', body: {} });
                showToast('PO Disetujui — siap terima barang (GRN)', 'success');
                await draw();
              } catch (err) {
                showToast(err.message, 'error');
              }
            }
          },
          {
            label: 'Terima (GRN)',
            icon: 'products',
            className: 'btn-success',
            visible: (row) => row.status === 'Approved',
            onClick: (row) => {
              openGrnModal({ po: row, warehouses, onReceived: draw });
            }
          },
          {
            label: 'Buat Vendor Bill',
            icon: 'finance',
            visible: (row) => ['Approved', 'Completed'].includes(row.status),
            onClick: async (row) => {
              if (!['Approved', 'Completed'].includes(row.status)) {
                return showToast('PO harus berstatus Approved atau Completed sebelum membuat Vendor Bill', 'error');
              }
              const sub = Number(row.subtotal || row.grand_total || 0);
              if (sub <= 0) return showToast('Nominal PO harus > 0', 'error');
              try {
                const taxRate = Number(row.tax_amount || 0) > 0 ? 11 : 0;
                const res = await apiRequest('/api/v1/finance/invoices', {
                  method: 'POST',
                  body: {
                    invoice_type: 'AP',
                    partner_id: row.vendor_id || 'vendor',
                    partner_name: row.vendor_name || 'Vendor',
                    subtotal: sub,
                    tax_rate: taxRate,
                    reference_type: 'PO',
                    reference_id: row.id,
                    project_id: row.project_id || null
                  }
                });
                showToast(`Vendor Bill ${res.data?.invoice_number || ''} berhasil dibuat di modul Finance`, 'success');
              } catch (err) {
                showToast(err.message, 'error');
              }
            }
          }
        ]
      });
    }
  }

  await draw();
}

export async function renderSalesPage(container) {
  let activeTab = 'sq';

  async function draw() {
    const [sqRes, soRes, custRes, projRes] = await Promise.all([
      apiRequest('/api/v1/sales/quotations'),
      apiRequest('/api/v1/sales/orders'),
      apiRequest('/api/v1/master-data/customers'),
      apiRequest('/api/v1/master-data/projects')
    ]);
    const quotations = sqRes.data || [];
    const orders = soRes.data || [];
    const sReturns = sretRes.data || [];
    const customers = custRes.data || [];
    const projects = (projRes.data || []).filter(isActiveProject);

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'sq' ? 'active' : ''}" data-stab="sq">Sales Quotation</button>
          <button class="tab-pill ${activeTab === 'so' ? 'active' : ''}" data-stab="so">Sales Order</button>
        </div>
        <div id="sales-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-stab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.stab; draw(); };
    });

    const dtRoot = container.querySelector('#sales-dt-root');
    if (activeTab === 'sq') {
      renderInlineDataTable(dtRoot, {
        title: 'Sales Quotation (SQ)',
        model: 'sales_quotations',
        columns: [
          { key: 'sq_number', label: 'No. SQ', editable: false },
          { key: 'customer_id', label: 'Customer', type: 'select', options: customers.map((c) => ({ value: c.id, label: c.name })), render: (v, r) => escapeHtml(r.customer_name || '-') },
          { key: 'project_id', label: 'Proyek', type: 'select', options: [{ value: '', label: '-- Umum --' }, ...projects.map((p) => ({ value: p.id, label: p.name }))], render: (v, r) => escapeHtml(r.project_name || '-') },
          { key: 'grand_total', label: 'Total', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Cancelled'], render: (v) => `<span class="badge badge-info">${escapeHtml(v || 'Draft')}</span>` }
        ],
        rows: quotations,
        searchPlaceholder: 'Cari SQ...',
        onCreateRow: async (payload) => {
          if (!payload.customer_id && customers[0]) payload.customer_id = customers[0].id;
          await apiRequest('/api/v1/sales/quotations', {
            method: 'POST',
            body: {
              customer_id: payload.customer_id,
              project_id: payload.project_id || null,
              subtotal: Number(payload.grand_total || 1000000)
            }
          });
          await draw();
        },
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              const items = (row.items && row.items.length) ? row.items : [{ description: `Penawaran ${row.sq_number}`, quantity: 1, unit_price: Number(row.grand_total || 0) }];
              openPrintPreviewModal({
                title: 'Sales Quotation',
                docType: 'QUOTATION / PENAWARAN',
                docNumber: row.sq_number,
                docDate: row.sq_date || row.created_at,
                status: row.status || 'Draft',
                metaPairs: [
                  { label: 'No. Penawaran', value: row.sq_number },
                  { label: 'Customer', value: row.customer_name || '-' },
                  { label: 'Proyek', value: row.project_name || 'Umum' },
                  { label: 'Status', value: row.status || 'Draft' }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'description', label: 'Deskripsi Pekerjaan / Barang' },
                  { key: 'quantity', label: 'Qty', align: 'right', width: '70px' },
                  { key: 'unit_price', label: 'Harga', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: items,
                summaryPairs: [{ label: 'Total Penawaran', value: formatIdr(row.grand_total || 0), highlight: true }],
                signatures: [{ role: 'Sales Representative' }, { role: 'Disetujui Customer' }]
              });
            }
          },
          {
            label: 'Jadi SO',
            icon: 'next',
            onClick: async (row) => {
              try {
                await apiRequest(`/api/v1/sales/orders`, {
                  method: 'POST',
                  body: {
                    sq_id: row.id,
                    customer_id: row.customer_id,
                    project_id: row.project_id || null,
                    items: [{ description: `Order dari ${row.sq_number}`, quantity: 1, unit_price: Number(row.subtotal || row.grand_total || 0) }]
                  }
                });
                showToast('Sales Order dibuat', 'success');
                activeTab = 'so';
                await draw();
              } catch (err) {
                showToast(err.message, 'error');
              }
            }
          }
        ]
      });
    } else if (activeTab === 'sret') {
      renderInlineDataTable(dtRoot, {
        title: 'Sales Return &amp; Credit Note',
        model: 'trade_returns',
        columns: [
          { key: 'return_number', label: 'No. Credit Note', editable: false },
          { key: 'partner_name', label: 'Customer' },
          { key: 'item_name', label: 'Barang Retur' },
          { key: 'qty', label: 'Qty', type: 'number' },
          { key: 'amount', label: 'Nilai Credit Note', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'reason', label: 'Alasan' }
        ],
        rows: sReturns,
        searchPlaceholder: 'Cari sales return...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/sales/returns', {
            method: 'POST',
            body: {
              partner_name: payload.partner_name || (customers[0]?.name || 'Customer'),
              item_name: payload.item_name || 'Barang Retur',
              qty: Number(payload.qty || 1),
              amount: Number(payload.amount || 0),
              reason: payload.reason || 'Retur penjualan'
            }
          });
          await draw();
        }
      });
    } else {
      renderInlineDataTable(dtRoot, {
        title: 'Sales Order (SO)',
        model: 'sales_orders',
        columns: [
          { key: 'so_number', label: 'No. SO', editable: false },
          { key: 'so_date', label: 'Tanggal', type: 'date' },
          { key: 'customer_name', label: 'Customer', editable: false },
          { key: 'grand_total', label: 'Total', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Cancelled'], render: (v) => `<span class="badge badge-success">${escapeHtml(v || 'Confirmed')}</span>` }
        ],
        rows: orders,
        searchPlaceholder: 'Cari Sales Order...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              const items = (row.items && row.items.length) ? row.items : [{ description: `Sales Order ${row.so_number}`, quantity: 1, unit_price: Number(row.grand_total || 0) }];
              openPrintPreviewModal({
                title: 'Sales Order',
                docType: 'SALES ORDER',
                docNumber: row.so_number,
                docDate: row.so_date || row.created_at,
                status: row.status || 'Confirmed',
                metaPairs: [
                  { label: 'No. SO', value: row.so_number },
                  { label: 'Customer', value: row.customer_name || '-' },
                  { label: 'Tanggal Order', value: row.so_date || '-' },
                  { label: 'Status', value: row.status || 'Confirmed' }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'description', label: 'Deskripsi Barang / Jasa' },
                  { key: 'quantity', label: 'Qty', align: 'right', width: '70px' },
                  { key: 'unit_price', label: 'Harga', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: items,
                summaryPairs: [{ label: 'Grand Total', value: formatIdr(row.grand_total || 0), highlight: true }],
                signatures: [{ role: 'Sales Admin' }, { role: 'Manager Operasional' }, { role: 'Customer' }]
              });
            }
          }
        ]
      });
    }
  }

  await draw();
}
