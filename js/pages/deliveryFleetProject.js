import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';
import { openPrintPreviewModal, formatIdr } from '../components/printPreviewModal.js';
import { escapeHtml, iconHtml, renderAutocompleteField, initAutocompletes, isActiveProject } from '../utils.js';

function printSuratJalanDoc(row) {
  const items = (row.items && row.items.length) ? row.items : [{ description: 'Barang Pengiriman', quantity: 1, uom_code: 'PCS', condition_note: 'Good', remarks: '-' }];
  const sjNo = row.sj_number || row.delivery_number || '-';
  const isRetur = row.direction === 'RETURN';
  openPrintPreviewModal({
    title: isRetur ? 'Surat Jalan Retur Proyek' : 'Surat Jalan Pengiriman',
    docType: isRetur ? 'SURAT JALAN RETUR / PENGEMBALIAN' : 'SURAT JALAN / DELIVERY ORDER',
    docNumber: sjNo,
    docDate: row.sj_date || row.created_at,
    status: row.status || 'Approved',
    metaPairs: [
      { label: 'No. Surat Jalan', value: sjNo },
      { label: 'Arah / Tipe', value: `${isRetur ? 'RETUR KE GUDANG' : 'PENGIRIMAN'} (${row.delivery_type || '-'})` },
      { label: 'Gudang', value: row.warehouse_name || '-' },
      { label: 'Proyek / Site', value: row.project_name || '-' },
      { label: 'Customer / Penerima', value: row.customer_name || row.project_name || '-' },
      { label: 'Alamat Tujuan', value: row.destination_address || '-' },
      { label: 'Driver', value: row.driver_name || '-' },
      { label: 'Kendaraan / Nopol', value: [row.vehicle_name, row.license_plate || row.plate_number].filter(Boolean).join(' - ') || '-' }
    ],
    columns: [
      { key: '__no', label: 'No', align: 'center', width: '40px' },
      { key: 'item_type', label: 'Tipe', width: '85px', format: (v) => escapeHtml(String(v || 'product').toUpperCase()) },
      { key: 'description', label: 'Nama / Deskripsi Barang & Alat' },
      { key: 'quantity', label: 'Qty', align: 'right', width: '65px' },
      { key: 'uom_code', label: 'Satuan', align: 'center', width: '70px' },
      { key: 'condition_note', label: 'Kondisi', width: '110px' },
      { key: 'remarks', label: 'Keterangan' }
    ],
    rows: items,
    notes: row.remarks || 'Harap periksa kondisi dan jumlah barang sebelum menandatangani Surat Jalan ini.',
    signatures: [
      { role: 'Dibuat / Gudang', name: row.created_by_name || '' },
      { role: 'Driver / Pengantar', name: row.driver_name || '' },
      { role: 'Penerima', name: row.receiver_name || '' }
    ]
  });
}

function printBeritaAcaraDoc(ba) {
  openPrintPreviewModal({
    title: `Berita Acara ${ba.ba_type}`,
    docType: `BERITA ACARA ${String(ba.ba_type || 'KERUSAKAN').toUpperCase()}`,
    docNumber: ba.ba_number,
    docDate: ba.ba_date || ba.created_at,
    status: ba.status || 'Draft',
    metaPairs: [
      { label: 'Nomor Berita Acara', value: ba.ba_number },
      { label: 'Jenis Kejadian', value: ba.ba_type || 'Kerusakan' },
      { label: 'Sumber', value: ba.source_type === 'TOOL_BORROWING' ? 'Peminjaman Alat Perorangan' : 'Pengembalian Site / Proyek' },
      { label: 'Proyek / Peminjam', value: ba.project_name || ba.borrower_name || '-' },
      { label: 'Dibuat Oleh', value: ba.created_by_name || '-' },
      { label: 'Disetujui Oleh', value: ba.approved_by_name || 'Menunggu Approval' }
    ],
    columns: [
      { key: '__no', label: 'No', align: 'center', width: '40px' },
      { key: 'item_code', label: 'Kode Item', width: '100px' },
      { key: 'description', label: 'Nama Barang / Tools / Equipment' },
      { key: 'quantity', label: 'Qty', align: 'right', width: '65px' },
      { key: 'uom_code', label: 'Satuan', align: 'center', width: '70px' },
      { key: 'estimated_loss', label: 'Estimasi Kerugian', align: 'right', format: (v) => formatIdr(v) }
    ],
    rows: [{
      item_code: ba.item_code || '-',
      description: ba.description || '-',
      quantity: ba.quantity || 1,
      uom_code: ba.uom_code || 'PCS',
      estimated_loss: ba.estimated_loss || 0
    }],
    summaryPairs: [
      { label: 'Total Estimasi Kerugian', value: formatIdr(ba.estimated_loss || 0), highlight: true }
    ],
    notes: `Kronologi Kejadian:\n${ba.chronology || '-'}\n\nTindak Lanjut:\n${ba.action_taken || '-'}`,
    signatures: [
      { role: 'Pelapor / Pembuat', name: ba.created_by_name || '' },
      { role: 'HRD / GA' },
      { role: 'Direktur Operasional', name: ba.approved_by_name || '' }
    ]
  });
}

function openOutboundSjModal({ catalog, warehouses, projects, customers, drivers, vehicles, defaultType = 'Project Site', onCreated }) {
  const existing = document.getElementById('sj-outbound-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'sj-outbound-modal';
  overlay.className = 'modal-overlay';

  const catOptions = catalog.map((c) => ({
    value: `${c.item_type}:${c.id}`,
    label: `[${String(c.item_type).toUpperCase()}] ${c.code ? c.code + ' - ' : ''}${c.name}`,
    sub: `${c.uom || 'PCS'}${c.extra ? ' | ' + c.extra : ''}`,
    raw: c
  }));

  let lineItems = [{ catKey: '', item_type: 'product', product_id: null, tool_id: null, consumable_id: null, item_code: '', description: '', quantity: 1, uom_code: 'PCS' }];
  let hdrState = {
    delivery_type: defaultType === 'Project Delivery' ? 'Project Site' : (defaultType || 'Project Site'),
    warehouse_id: warehouses[0]?.id || '',
    target_warehouse_id: warehouses[1]?.id || warehouses[0]?.id || '',
    project_id: projects[0]?.id || '',
    customer_id: customers[0]?.id || '',
    driver_id: drivers[0]?.id || '',
    vehicle_id: vehicles[0]?.id || '',
    destination_address: '',
    remarks: ''
  };

  function computeAutoDestination() {
    if (hdrState.delivery_type === 'Project Site') {
      const pr = projects.find((x) => x.id === hdrState.project_id);
      return pr ? (pr.location || pr.name) : 'Site Proyek';
    }
    if (hdrState.delivery_type === 'Customer Delivery') {
      const cu = customers.find((x) => x.id === hdrState.customer_id);
      return cu ? (cu.address || cu.name) : 'Alamat Customer';
    }
    if (hdrState.delivery_type === 'Internal Transfer') {
      const tw = warehouses.find((x) => x.id === hdrState.target_warehouse_id);
      return tw ? `Transfer Internal ke ${tw.name}${tw.address ? ' - ' + tw.address : ''}` : 'Transfer Internal Antar Gudang';
    }
    return '';
  }
  hdrState.destination_address = computeAutoDestination();

  function renderModal() {
    overlay.innerHTML = `
      <div class="modal-card" style="width:min(960px,96vw);max-height:92vh;display:flex;flex-direction:column;">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
          <strong style="font-size:15px;">Buat Surat Jalan Pengiriman (Barang / Tools / Consumables)</strong>
          <button type="button" class="btn btn-sm sjm-close">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <form class="sjm-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Tipe Pengiriman</label>
              <select class="inline-input sjm-type">
                <option value="Project Site" ${hdrState.delivery_type === 'Project Site' ? 'selected' : ''}>Project Site</option>
                <option value="Customer Delivery" ${hdrState.delivery_type === 'Customer Delivery' ? 'selected' : ''}>Customer Delivery</option>
                <option value="Internal Transfer" ${hdrState.delivery_type === 'Internal Transfer' ? 'selected' : ''}>Internal Transfer</option>
              </select>
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Gudang Asal</label>
              ${renderAutocompleteField({
                key: 'warehouse_id',
                value: hdrState.warehouse_id,
                options: warehouses.map((w) => ({ value: w.id, label: `${w.code || ''} - ${w.name}` })),
                placeholder: 'Ketik gudang asal...',
                inputClass: 'inline-input sjm-wh'
              })}
            </div>
            <div style="display:${hdrState.delivery_type === 'Internal Transfer' ? 'block' : 'none'};" class="sjm-twh-wrap">
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Gudang Tujuan (Internal)</label>
              ${renderAutocompleteField({
                key: 'target_warehouse_id',
                value: hdrState.target_warehouse_id,
                options: warehouses.map((w) => ({ value: w.id, label: `${w.code || ''} - ${w.name}` })),
                placeholder: 'Pilih gudang tujuan...',
                inputClass: 'inline-input sjm-twh'
              })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Proyek / Site</label>
              ${renderAutocompleteField({
                key: 'project_id',
                value: hdrState.project_id,
                options: [{ value: '', label: '-- Non-Proyek --' }, ...projects.map((p) => ({ value: p.id, label: `${p.code || ''} - ${p.name}` }))],
                placeholder: 'Ketik nama proyek...',
                inputClass: 'inline-input sjm-proj'
              })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Customer (Opsional)</label>
              ${renderAutocompleteField({
                key: 'customer_id',
                value: hdrState.delivery_type === 'Customer Delivery' ? hdrState.customer_id : '',
                options: [{ value: '', label: '-- Tanpa Customer --' }, ...customers.map((c) => ({ value: c.id, label: c.name }))],
                placeholder: 'Ketik customer...',
                inputClass: 'inline-input sjm-cust'
              })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Driver</label>
              ${renderAutocompleteField({
                key: 'driver_id',
                value: hdrState.driver_id,
                options: drivers.map((d) => ({ value: d.id, label: d.full_name || d.name })),
                placeholder: 'Ketik nama driver...',
                inputClass: 'inline-input sjm-drv'
              })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Kendaraan</label>
              ${renderAutocompleteField({
                key: 'vehicle_id',
                value: hdrState.vehicle_id,
                options: vehicles.map((v) => ({ value: v.id, label: `${v.license_plate || ''} - ${v.name}` })),
                placeholder: 'Ketik nopol / kendaraan...',
                inputClass: 'inline-input sjm-veh'
              })}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:2fr 1fr;gap:12px;">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Alamat Tujuan / Site (Auto-Fill sesuai Tipe)</label>
              <input type="text" class="inline-input sjm-dest" value="${escapeHtml(hdrState.destination_address)}" required />
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Catatan</label>
              <input type="text" class="inline-input sjm-remarks" value="${escapeHtml(hdrState.remarks)}" placeholder="Keterangan pengiriman..." />
            </div>
          </div>

          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:13px;">Daftar Barang / Tools &amp; Equipment / Consumables (Stok Otomatis Berkurang)</strong>
              <span style="font-size:11.5px;color:var(--text-muted);">Tekan Enter pada baris terisi untuk baris baru</span>
            </div>
            <table class="erp-table">
              <thead><tr><th style="width:44%;">Cari Item (Ketik Nama/Kode)</th><th>Qty</th><th>Satuan</th><th>Aksi</th></tr></thead>
              <tbody>
                ${lineItems.map((ln, idx) => `
                  <tr data-lidx="${idx}">
                    <td>
                      ${renderAutocompleteField({
                        key: `item_${idx}`,
                        value: ln.catKey,
                        options: catOptions,
                        placeholder: 'Ketik produk, tool, atau consumable...',
                        inputClass: 'inline-input sjm-cat-val'
                      })}
                    </td>
                    <td><input type="number" min="0.01" step="any" class="inline-input sjm-qty" value="${ln.quantity}" style="width:85px;" /></td>
                    <td><input type="text" class="inline-input sjm-uom" value="${escapeHtml(ln.uom_code)}" style="width:75px;" /></td>
                    <td>${lineItems.length > 1 ? `<button type="button" class="btn btn-sm sjm-del-line">${iconHtml('trash', 13)}</button>` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <div style="margin-top:6px;">
              <button type="button" class="btn btn-sm sjm-add-line" title="Tambah Baris (Enter)" style="padding:3px 12px;font-weight:700;font-size:14px;">+</button>
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--border-color);padding-top:12px;">
            <button type="button" class="btn btn-sm sjm-cancel">Batal</button>
            <button type="submit" class="btn btn-sm btn-primary">${iconHtml('save', 14)} Terbitkan Surat Jalan &amp; Potong Stok</button>
          </div>
        </form>
      </div>
    `;

    overlay.querySelector('.sjm-type').onchange = (e) => {
      hdrState.delivery_type = e.target.value;
      hdrState.destination_address = computeAutoDestination();
      const twhWrap = overlay.querySelector('.sjm-twh-wrap');
      if (twhWrap) twhWrap.style.display = hdrState.delivery_type === 'Internal Transfer' ? 'block' : 'none';
      const destInp = overlay.querySelector('.sjm-dest');
      if (destInp) destInp.value = hdrState.destination_address;
    };
    overlay.querySelector('.sjm-dest').oninput = (e) => { hdrState.destination_address = e.target.value; };
    overlay.querySelector('.sjm-remarks').oninput = (e) => { hdrState.remarks = e.target.value; };

    initAutocompletes(overlay, (opt, wrap) => {
      const hidden = wrap.querySelector('input[type="hidden"]');
      if (hidden) {
        if (hidden.classList.contains('sjm-wh')) hdrState.warehouse_id = opt.value;
        if (hidden.classList.contains('sjm-twh')) {
          hdrState.target_warehouse_id = opt.value;
          if (hdrState.delivery_type === 'Internal Transfer') {
            hdrState.destination_address = computeAutoDestination();
            overlay.querySelector('.sjm-dest').value = hdrState.destination_address;
          }
        }
        if (hidden.classList.contains('sjm-proj')) {
          hdrState.project_id = opt.value;
          if (hdrState.delivery_type === 'Project Site') {
            hdrState.destination_address = computeAutoDestination();
            overlay.querySelector('.sjm-dest').value = hdrState.destination_address;
          }
        }
        if (hidden.classList.contains('sjm-cust')) {
          hdrState.customer_id = opt.value;
          if (hdrState.delivery_type === 'Customer Delivery') {
            hdrState.destination_address = computeAutoDestination();
            overlay.querySelector('.sjm-dest').value = hdrState.destination_address;
          }
        }
        if (hidden.classList.contains('sjm-drv')) hdrState.driver_id = opt.value;
        if (hidden.classList.contains('sjm-veh')) hdrState.vehicle_id = opt.value;
      }
      const tr = wrap.closest('tr[data-lidx]');
      if (!tr) return;
      const idx = Number(tr.dataset.lidx);
      const raw = opt.raw;
      if (raw) {
        lineItems[idx] = {
          catKey: opt.value,
          item_type: raw.item_type,
          product_id: raw.item_type === 'product' ? raw.id : null,
          tool_id: raw.item_type === 'tool' ? raw.id : null,
          consumable_id: raw.item_type === 'consumable' ? raw.id : null,
          item_code: raw.code || '',
          description: raw.name,
          quantity: lineItems[idx].quantity || 1,
          uom_code: raw.uom || 'PCS'
        };
        tr.querySelector('.sjm-uom').value = lineItems[idx].uom_code;
      }
    });

    overlay.querySelector('.sjm-close').onclick = () => overlay.remove();
    overlay.querySelector('.sjm-cancel').onclick = () => overlay.remove();
    function addSjLine(focusNew = false) {
      lineItems.push({ catKey: '', item_type: 'product', product_id: null, tool_id: null, consumable_id: null, item_code: '', description: '', quantity: 1, uom_code: 'PCS' });
      renderModal();
      if (focusNew) {
        const lastInp = overlay.querySelector(`tr[data-lidx="${lineItems.length - 1}"] .ac-text-input`);
        if (lastInp) lastInp.focus();
      }
    }

    function isSjRowComplete(it) {
      return Boolean(it && String(it.description || '').trim() && Number(it.quantity || 0) > 0);
    }

    overlay.querySelector('.sjm-add-line').onclick = () => addSjLine(true);

    overlay.querySelectorAll('tr[data-lidx]').forEach((tr) => {
      const idx = Number(tr.dataset.lidx);
      const textInp = tr.querySelector('.ac-text-input');
      const qtyInp = tr.querySelector('.sjm-qty');
      const uomInp = tr.querySelector('.sjm-uom');

      qtyInp.oninput = (e) => { lineItems[idx].quantity = Number(e.target.value || 0); };
      uomInp.oninput = (e) => { lineItems[idx].uom_code = e.target.value; };

      tr.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        const acList = tr.querySelector('.ac-list');
        if (e.target === textInp && acList && acList.style.display !== 'none') return;
        e.preventDefault();
        lineItems[idx].quantity = Number(qtyInp.value || 0);
        lineItems[idx].uom_code = uomInp.value;
        if (isSjRowComplete(lineItems[idx])) {
          if (idx === lineItems.length - 1) addSjLine(true);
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
          if (document.activeElement && document.activeElement.classList.contains('sjm-add-line')) return;
          if (lineItems.length > 1 && lineItems[idx] && !isSjRowComplete(lineItems[idx])) {
            lineItems.splice(idx, 1);
            renderModal();
          }
        }, 160);
      });

      const del = tr.querySelector('.sjm-del-line');
      if (del) del.onclick = () => { lineItems.splice(idx, 1); renderModal(); };
    });

    overlay.querySelector('.sjm-form').onsubmit = async (e) => {
      e.preventDefault();
      const validItems = lineItems.filter((l) => l.description && l.quantity > 0);
      if (!validItems.length) return showToast('Pilih minimal 1 item barang/tools/consumables', 'error');
      try {
        const res = await apiRequest('/api/v1/logistics/surat-jalan', {
          method: 'POST',
          body: {
            direction: 'OUTBOUND',
            delivery_type: overlay.querySelector('.sjm-type').value,
            warehouse_id: overlay.querySelector('.sjm-wh')?.value || null,
            project_id: overlay.querySelector('.sjm-proj')?.value || null,
            customer_id: overlay.querySelector('.sjm-cust')?.value || null,
            driver_id: overlay.querySelector('.sjm-drv')?.value || null,
            vehicle_id: overlay.querySelector('.sjm-veh')?.value || null,
            destination_address: overlay.querySelector('.sjm-dest').value,
            remarks: overlay.querySelector('.sjm-remarks').value,
            items: validItems
          }
        });
        showToast('Surat Jalan terbit & stok/alat otomatis terupdate', 'success');
        overlay.remove();
        await onCreated(res.data);
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  document.body.appendChild(overlay);
  renderModal();
}

function openProjectReturnModal({ projectId, projects, allocations, warehouses, drivers, vehicles, onReturned }) {
  const existing = document.getElementById('sj-return-modal');
  if (existing) existing.remove();

  const activeProjects = (projects || []).filter(isActiveProject);
  const projOpts = (activeProjects.length ? activeProjects : (projects || [])).map((p) => ({ value: p.id, label: `${p.code ? p.code + ' - ' : ''}${p.name}`, sub: p.status || 'Active' }));
  const whOpts = (warehouses || []).map((w) => ({ value: w.id, label: w.name, sub: w.code || '' }));
  const drvOpts = [{ value: '', label: '-- Pilih Driver --', sub: '' }, ...(drivers || []).map((d) => ({ value: d.id, label: d.full_name || d.name, sub: '' }))];
  const vehOpts = [{ value: '', label: '-- Pilih Kendaraan --', sub: '' }, ...(vehicles || []).map((v) => ({ value: v.id, label: `${v.license_plate || ''} - ${v.name}`, sub: '' }))];
  let selectedPid = projectId || (projOpts[0]?.value || '');
  const overlay = document.createElement('div');
  overlay.id = 'sj-return-modal';
  overlay.className = 'modal-overlay';

  function renderModal() {
    const openAllocs = allocations.filter((a) => a.project_id === selectedPid && Number(a.qty_outstanding) > 0);
    overlay.innerHTML = `
      <div class="modal-card" style="width:min(1020px,96vw);max-height:92vh;display:flex;flex-direction:column;">
        <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
          <strong style="font-size:15px;">Pengembalian / Transfer Retur dari Site ke Gudang (+ Auto Berita Acara)</strong>
          <button type="button" class="btn btn-sm ret-close">${iconHtml('cancel', 13)} Tutup</button>
        </div>
        <form class="ret-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Proyek / Site Asal</label>
              ${renderAutocompleteField({ key: 'ret_proj', value: selectedPid, options: projOpts, placeholder: 'Ketik proyek...', inputClass: 'ret-proj-ac' })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Gudang Penerima (Stok Bertambah)</label>
              ${renderAutocompleteField({ key: 'ret_wh', value: warehouses[0]?.id || '', options: whOpts, placeholder: 'Ketik gudang...', inputClass: 'ret-wh-ac' })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Driver</label>
              ${renderAutocompleteField({ key: 'ret_drv', value: '', options: drvOpts, placeholder: 'Ketik nama driver...', inputClass: 'ret-drv-ac' })}
            </div>
            <div>
              <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Kendaraan</label>
              ${renderAutocompleteField({ key: 'ret_veh', value: '', options: vehOpts, placeholder: 'Ketik nopol / kendaraan...', inputClass: 'ret-veh-ac' })}
            </div>
          </div>

          <div class="table-wrap">
            <table class="erp-table">
              <thead>
                <tr>
                  <th>Item / Tools / Barang</th>
                  <th>Tipe</th>
                  <th>Sisa Tanggungan</th>
                  <th>Qty Baik (Masuk Gudang)</th>
                  <th>Qty Rusak</th>
                  <th>Qty Hilang</th>
                  <th>Est. Rugi (Rp)</th>
                  <th>Kronologi (Jika Rusak/Hilang)</th>
                </tr>
              </thead>
              <tbody>
                ${openAllocs.length ? openAllocs.map((a) => `
                  <tr data-aid="${escapeHtml(a.id)}">
                    <td><strong>${escapeHtml(a.description)}</strong><div style="font-size:11px;color:var(--text-muted);">${escapeHtml(a.sj_number || '')}</div></td>
                    <td><span class="badge badge-info">${escapeHtml(String(a.item_type).toUpperCase())}</span></td>
                    <td><strong>${a.qty_outstanding} ${escapeHtml(a.uom_code)}</strong></td>
                    <td><input type="number" min="0" max="${a.qty_outstanding}" step="any" class="inline-input ret-good" value="${a.qty_outstanding}" style="width:76px;" /></td>
                    <td><input type="number" min="0" max="${a.qty_outstanding}" step="any" class="inline-input ret-dmg" value="0" style="width:70px;" /></td>
                    <td><input type="number" min="0" max="${a.qty_outstanding}" step="any" class="inline-input ret-lost" value="0" style="width:70px;" /></td>
                    <td><input type="number" min="0" step="any" class="inline-input ret-loss" value="0" style="width:100px;" /></td>
                    <td><input type="text" class="inline-input ret-chron" placeholder="Kronologi kerusakan/hilang..." /></td>
                  </tr>
                `).join('') : `<tr><td colspan="8" style="text-align:center;padding:18px;color:var(--success);font-weight:600;">Proyek ini sudah 0 tanggungan (Settled).</td></tr>`}
              </tbody>
            </table>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;border-top:1px solid var(--border-color);padding-top:12px;">
            <button type="button" class="btn btn-sm ret-cancel">Batal</button>
            ${openAllocs.length ? `<button type="submit" class="btn btn-sm btn-primary">${iconHtml('save', 14)} Proses Retur &amp; Buat Berita Acara</button>` : ''}
          </div>
        </form>
      </div>
    `;

    initAutocompletes(overlay, (opt, wrap) => {
      const hidden = wrap.querySelector('.ac-value-input');
      if (hidden && hidden.dataset.key === 'ret_proj') {
        selectedPid = opt.value;
        renderModal();
      }
    });
    overlay.querySelector('.ret-close').onclick = () => overlay.remove();
    overlay.querySelector('.ret-cancel').onclick = () => overlay.remove();

    const form = overlay.querySelector('.ret-form');
    if (openAllocs.length) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const items = [];
        overlay.querySelectorAll('tbody tr[data-aid]').forEach((tr) => {
          const g = Number(tr.querySelector('.ret-good').value || 0);
          const d = Number(tr.querySelector('.ret-dmg').value || 0);
          const l = Number(tr.querySelector('.ret-lost').value || 0);
          if (g + d + l > 0) {
            items.push({
              allocation_id: tr.dataset.aid,
              qty_good: g,
              qty_damaged: d,
              qty_lost: l,
              estimated_loss: Number(tr.querySelector('.ret-loss').value || 0),
              chronology: tr.querySelector('.ret-chron').value
            });
          }
        });
        if (!items.length) return showToast('Isi minimal 1 item untuk dikembalikan', 'error');
        try {
          const res = await apiRequest('/api/v1/logistics/project-returns', {
            method: 'POST',
            body: {
              project_id: selectedPid,
              warehouse_id: overlay.querySelector('[data-key="ret_wh"]')?.value || warehouses[0]?.id || null,
              driver_id: overlay.querySelector('[data-key="ret_drv"]')?.value || null,
              vehicle_id: overlay.querySelector('[data-key="ret_veh"]')?.value || null,
              items
            }
          });
          const baCount = (res.data?.beritaAcaraList || []).length;
          showToast(baCount ? `Retur selesai & ${baCount} Berita Acara otomatis dibuat` : 'Retur selesai & stok gudang bertambah', 'success');
          overlay.remove();
          await onReturned(res.data);
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    }
  }

  document.body.appendChild(overlay);
  renderModal();
}

export async function renderDeliveryFleetPage(container) {
  let activeTab = 'sj';

  async function draw() {
    const [sjRes, allocRes, baRes, flRes, drvRes, vehRes, projRes, whRes, custRes, catRes] = await Promise.all([
      apiRequest('/api/v1/logistics/surat-jalan'),
      apiRequest('/api/v1/logistics/project-allocations'),
      apiRequest('/api/v1/logistics/berita-acara'),
      apiRequest('/api/v1/logistics/fleet-logs'),
      apiRequest('/api/v1/master-data/drivers'),
      apiRequest('/api/v1/master-data/vehicles'),
      apiRequest('/api/v1/master-data/projects'),
      apiRequest('/api/v1/master-data/warehouses'),
      apiRequest('/api/v1/master-data/customers'),
      apiRequest('/api/v1/procurement/catalog')
    ]);
    const sjList = sjRes.data || [];
    const allocations = allocRes.data?.allocations || [];
    const projectSummaries = allocRes.data?.projectSummaries || [];
    const beritaAcaraList = baRes.data || [];
    const fleetLogs = flRes.data || [];
    const drivers = drvRes.data || [];
    const vehicles = vehRes.data || [];
    const projects = (projRes.data || []).filter(isActiveProject);
    const warehouses = whRes.data || [];
    const customers = custRes.data || [];
    const catalog = catRes.data || [];

    const openProjectCount = projectSummaries.filter((p) => !p.is_zero_settled).length;

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'sj' ? 'active' : ''}" data-dftab="sj">Surat Jalan (${sjList.length})</button>
          <button class="tab-pill ${activeTab === 'alloc' ? 'active' : ''}" data-dftab="alloc">Tanggungan Proyek &amp; Retur (${openProjectCount} Aktif)</button>
          <button class="tab-pill ${activeTab === 'ba' ? 'active' : ''}" data-dftab="ba">Berita Acara (${beritaAcaraList.length})</button>
          <button class="tab-pill ${activeTab === 'fleet' ? 'active' : ''}" data-dftab="fleet">Fleet Trip &amp; Fuel Log</button>
        </div>
        <div id="df-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-dftab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.dftab; draw(); };
    });

    const dtRoot = container.querySelector('#df-dt-root');
    if (activeTab === 'sj') {
      renderInlineDataTable(dtRoot, {
        title: 'Surat Jalan Pengiriman & Retur',
        model: 'surat_jalan',
        extraButtons: [
          {
            label: '+ Buat Surat Jalan (Kirim Barang / Tools / Consumables)',
            icon: 'logistics',
            onClick: () => openOutboundSjModal({
              catalog, warehouses, projects, customers, drivers, vehicles,
              onCreated: async () => { await draw(); }
            })
          }
        ],
        columns: [
          { key: 'sj_number', label: 'No. Surat Jalan', editable: false, render: (v, r) => escapeHtml(r.sj_number || r.delivery_number || '-') },
          { key: 'direction', label: 'Arah', editable: false, render: (v) => `<span class="badge ${v === 'RETURN' ? 'badge-warning' : 'badge-info'}">${escapeHtml(v || 'OUTBOUND')}</span>` },
          { key: 'project_name', label: 'Proyek / Site', editable: false, render: (v, r) => escapeHtml(r.project_name || r.customer_name || '-') },
          { key: 'driver_id', label: 'Driver', type: 'select', options: drivers.map((d) => ({ value: d.id, label: d.full_name || d.name })), render: (v, r) => escapeHtml(r.driver_name || '-') },
          { key: 'vehicle_id', label: 'Kendaraan', type: 'select', options: vehicles.map((vh) => ({ value: vh.id, label: vh.license_plate || vh.name })), render: (v, r) => escapeHtml(r.license_plate || r.vehicle_name || '-') },
          { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Cancelled'], render: (v) => `<span class="badge badge-success">${escapeHtml(v || 'Approved')}</span>` }
        ],
        rows: sjList,
        searchPlaceholder: 'Cari Surat Jalan...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => printSuratJalanDoc(row)
          },
          {
            label: 'Delivered',
            icon: 'check',
            onClick: async (row) => {
              await apiRequest(`/api/v1/logistics/surat-jalan/${row.id}/status`, { method: 'PATCH', body: { status: 'Delivered', receiver_name: 'PIC Site' } });
              showToast('Surat Jalan selesai dikirim', 'success');
              await draw();
            }
          }
        ]
      });
    } else if (activeTab === 'alloc') {
      dtRoot.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <h3 style="margin:0;font-size:15px;">Status Tanggungan Barang &amp; Tools per Proyek</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm" id="btn-print-alloc">${iconHtml('print', 14)} Print Rekap Tanggungan Proyek</button>
            <button class="btn btn-primary btn-sm" id="btn-open-ret">+ Buat Pengembalian / Retur ke Gudang</button>
          </div>
        </div>
        <div class="kpi-grid" style="margin-bottom:16px;">
          ${projectSummaries.length ? projectSummaries.map((ps) => `
            <div class="kpi-card" style="border-left:4px solid ${ps.is_zero_settled ? 'var(--success)' : 'var(--warning)'};">
              <div class="kpi-label">${escapeHtml(ps.project_code || '')} — ${escapeHtml(ps.project_name)}</div>
              <div class="kpi-value" style="font-size:20px;margin:4px 0;">
                ${ps.is_zero_settled
                  ? '<span class="badge badge-success">0 Outstanding (LUNAS / SETTLED)</span>'
                  : `<span class="badge badge-warning">${ps.total_outstanding} Item Wajib Kembali</span>`}
              </div>
              <div style="font-size:12px;color:var(--text-secondary);">Dikirim: ${ps.total_sent} • Kembali: ${ps.total_returned} • Rusak/Hilang: ${ps.total_damaged_lost}</div>
              ${!ps.is_zero_settled ? `<button class="btn btn-sm btn-primary btn-ret-proj" data-pid="${escapeHtml(ps.project_id)}" style="margin-top:8px;">Proses Pengembalian</button>` : ''}
            </div>
          `).join('') : '<div style="color:var(--text-muted);font-size:13px;">Belum ada pengiriman barang/tools ke proyek. Buat Surat Jalan terlebih dahulu.</div>'}
        </div>
        <div id="alloc-table-root"></div>
      `;

      dtRoot.querySelector('#btn-open-ret').onclick = () => openProjectReturnModal({
        projects, allocations, warehouses, drivers, vehicles,
        onReturned: async (retData) => {
          await draw();
          if (retData?.beritaAcaraList?.length) {
            printBeritaAcaraDoc(retData.beritaAcaraList[0]);
          }
        }
      });
      dtRoot.querySelectorAll('.btn-ret-proj').forEach((btn) => {
        btn.onclick = () => openProjectReturnModal({
          projectId: btn.dataset.pid, projects, allocations, warehouses, drivers, vehicles,
          onReturned: async (retData) => {
            await draw();
            if (retData?.beritaAcaraList?.length) {
              printBeritaAcaraDoc(retData.beritaAcaraList[0]);
            }
          }
        });
      });
      dtRoot.querySelector('#btn-print-alloc').onclick = () => {
        openPrintPreviewModal({
          title: 'Rekap Tanggungan Barang & Tools Proyek',
          docType: 'PROJECT ALLOCATION & OUTSTANDING REPORT',
          docNumber: 'ALLOC-' + new Date().toISOString().slice(0, 10),
          docDate: new Date().toISOString().slice(0, 10),
          orientation: 'landscape',
          columns: [
            { key: '__no', label: 'No', align: 'center', width: '40px' },
            { key: 'project_name', label: 'Proyek / Site' },
            { key: 'sj_number', label: 'No. Surat Jalan' },
            { key: 'item_type', label: 'Tipe' },
            { key: 'description', label: 'Barang / Tools' },
            { key: 'qty_sent', label: 'Dikirim', align: 'right' },
            { key: 'qty_returned', label: 'Kembali', align: 'right' },
            { key: 'qty_damaged_lost', label: 'Rusak/Hilang', align: 'right' },
            { key: 'qty_outstanding', label: 'Sisa Tanggungan', align: 'right' },
            { key: 'status', label: 'Status' }
          ],
          rows: allocations,
          signatures: [{ role: 'Gudang / Logistik' }, { role: 'Project Manager' }]
        });
      };

      renderInlineDataTable(dtRoot.querySelector('#alloc-table-root'), {
        title: 'Rincian Alokasi Item Proyek',
        model: 'project_site_allocations',
        columns: [
          { key: 'project_name', label: 'Proyek', editable: false },
          { key: 'sj_number', label: 'No. SJ', editable: false },
          { key: 'item_type', label: 'Tipe', editable: false },
          { key: 'description', label: 'Item / Tools', editable: false },
          { key: 'qty_sent', label: 'Kirim', editable: false },
          { key: 'qty_returned', label: 'Kembali', editable: false },
          { key: 'qty_damaged_lost', label: 'Rusak/Hilang', editable: false },
          { key: 'qty_outstanding', label: 'Sisa', editable: false, render: (v) => `<strong>${v}</strong>` },
          { key: 'status', label: 'Status', editable: false, render: (v) => `<span class="badge ${v === 'Settled' ? 'badge-success' : 'badge-warning'}">${escapeHtml(v)}</span>` }
        ],
        rows: allocations,
        searchPlaceholder: 'Cari tanggungan proyek...'
      });
    } else if (activeTab === 'ba') {
      renderInlineDataTable(dtRoot, {
        title: 'Berita Acara Kerusakan / Kehilangan',
        model: 'berita_acara',
        columns: [
          { key: 'ba_number', label: 'No. Berita Acara', editable: false },
          { key: 'ba_date', label: 'Tanggal', editable: false },
          { key: 'ba_type', label: 'Jenis', editable: false, render: (v) => `<span class="badge badge-danger">${escapeHtml(v)}</span>` },
          { key: 'description', label: 'Barang / Tools', editable: false },
          { key: 'quantity', label: 'Qty', editable: false },
          { key: 'estimated_loss', label: 'Est. Rugi', editable: false, render: (v) => formatIdr(v) },
          { key: 'created_by_name', label: 'Pelapor', editable: false },
          { key: 'approved_by_name', label: 'Disetujui Oleh', editable: false, render: (v) => escapeHtml(v || '-') },
          { key: 'status', label: 'Status', editable: false, render: (v) => `<span class="badge ${v === 'Approved' ? 'badge-success' : 'badge-warning'}">${escapeHtml(v)}</span>` }
        ],
        rows: beritaAcaraList,
        searchPlaceholder: 'Cari Berita Acara...',
        customActions: [
          {
            label: 'Print / PDF BA',
            icon: 'print',
            onClick: (row) => printBeritaAcaraDoc(row)
          },
          {
            label: 'Approve',
            icon: 'check',
            onClick: async (row) => {
              await apiRequest(`/api/v1/logistics/berita-acara/${row.id}/approve`, { method: 'POST', body: {} });
              showToast('Berita Acara disetujui', 'success');
              await draw();
            }
          }
        ]
      });
    } else {
      renderInlineDataTable(dtRoot, {
        title: 'Fleet Trip & Fuel Log',
        model: 'fleet_logs',
        columns: [
          { key: 'log_date', label: 'Tanggal', type: 'date' },
          { key: 'vehicle_id', label: 'Kendaraan', type: 'select', options: vehicles.map((vh) => ({ value: vh.id, label: vh.license_plate || vh.name })), render: (v, r) => escapeHtml(r.license_plate || r.vehicle_name || '-') },
          { key: 'driver_id', label: 'Driver', type: 'select', options: drivers.map((d) => ({ value: d.id, label: d.full_name || d.name })), render: (v, r) => escapeHtml(r.driver_name || '-') },
          { key: 'km_start', label: 'KM Awal', type: 'number' },
          { key: 'km_end', label: 'KM Akhir', type: 'number' },
          { key: 'fuel_cost', label: 'Biaya BBM', type: 'number', render: (v) => formatIdr(v) }
        ],
        rows: fleetLogs,
        searchPlaceholder: 'Cari log kendaraan...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/logistics/fleet-logs', {
            method: 'POST',
            body: {
              vehicle_id: payload.vehicle_id || (vehicles[0] && vehicles[0].id),
              driver_id: payload.driver_id || (drivers[0] && drivers[0].id),
              km_start: Number(payload.km_start || 0),
              km_end: Number(payload.km_end || 0),
              fuel_cost: Number(payload.fuel_cost || 0)
            }
          });
          await draw();
        }
      });
    }
  }

  await draw();
}


async function openCreateProjectModal({ onCreated }) {
  const existing = document.getElementById('pm-create-project-modal');
  if (existing) existing.remove();
  const [custRes, empRes] = await Promise.all([
    apiRequest('/api/v1/master-data/customers'),
    apiRequest('/api/v1/master-data/employees')
  ]);
  const customers = custRes.data || [];
  const employees = empRes.data || [];

  const overlay = document.createElement('div');
  overlay.id = 'pm-create-project-modal';
  overlay.className = 'modal-overlay';
  const today = new Date().toISOString().slice(0, 10);
  overlay.innerHTML = `
    <div class="modal-card" style="width:min(680px,95vw);max-height:92vh;display:flex;flex-direction:column;">
      <div style="padding:14px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;background:var(--bg-muted);">
        <strong style="font-size:15px;">Buat Proyek Baru</strong>
        <button type="button" class="btn btn-sm pmc-close">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      <form class="pmc-form" style="padding:18px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Kode Proyek (Auto jika kosong)</label>
            <input type="text" class="inline-input pmc-code" placeholder="Contoh: PRJ-2026-02" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Status</label>
            <select class="inline-input pmc-status">
              <option value="Draft" selected>Draft</option>
              <option value="Running">Running</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div style="grid-column:1/-1;">
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Nama Proyek *</label>
            <input type="text" class="inline-input pmc-name" placeholder="Nama proyek..." required />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Customer</label>
            ${renderAutocompleteField({
              key: 'customer_id',
              value: '',
              options: [{ value: '', label: '-- Pilih Customer --' }, ...customers.map((c) => ({ value: c.id, label: c.name, sub: c.code || '' }))],
              placeholder: 'Ketik nama customer...',
              inputClass: 'pmc-cust-ac'
            })}
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Project Manager</label>
            ${renderAutocompleteField({
              key: 'manager_id',
              value: '',
              options: [{ value: '', label: '-- Pilih Project Manager --' }, ...employees.map((e) => ({ value: e.id, label: e.full_name || e.name || e.id, sub: e.position || e.department || '' }))],
              placeholder: 'Ketik nama Project Manager...',
              inputClass: 'pmc-mgr-ac'
            })}
          </div>
          <div style="grid-column:1/-1;">
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Lokasi / Site</label>
            <input type="text" class="inline-input pmc-loc" placeholder="Kota / kawasan / site proyek..." />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Tanggal Mulai</label>
            <input type="date" class="inline-input pmc-start" value="${today}" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Tanggal Selesai</label>
            <input type="date" class="inline-input pmc-end" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Nilai Kontrak (Rp)</label>
            <input type="number" min="0" step="1000" class="inline-input pmc-contract" value="0" />
          </div>
          <div>
            <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Budget Proyek (Rp)</label>
            <input type="number" min="0" step="1000" class="inline-input pmc-budget" value="0" />
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:10px;border-top:1px solid var(--border-color);">
          <button type="button" class="btn btn-sm pmc-close">Batal</button>
          <button type="submit" class="btn btn-sm btn-primary">${iconHtml('check', 13)} Simpan Proyek</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelectorAll('.pmc-close').forEach((b) => { b.onclick = () => overlay.remove(); });
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('.pmc-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest('/api/v1/master-data/projects', {
        method: 'POST',
        body: {
          code: overlay.querySelector('.pmc-code').value.trim() || undefined,
          name: overlay.querySelector('.pmc-name').value.trim(),
          customer_id: overlay.querySelector('.ac-value-input[data-key="customer_id"]')?.value || null,
          manager_id: overlay.querySelector('.ac-value-input[data-key="manager_id"]')?.value || null,
          location: overlay.querySelector('.pmc-loc').value.trim() || null,
          start_date: overlay.querySelector('.pmc-start').value || null,
          end_date: overlay.querySelector('.pmc-end').value || null,
          contract_value: Number(overlay.querySelector('.pmc-contract').value || 0),
          budget: Number(overlay.querySelector('.pmc-budget').value || 0),
          status: overlay.querySelector('.pmc-status').value || 'Draft'
        }
      });
      showToast('Proyek baru berhasil dibuat', 'success');
      overlay.remove();
      if (onCreated) await onCreated(res.data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function normalizeProjectStage(status) {
  const s = String(status || '').trim().toLowerCase();
  if (['completed', 'closed', 'selesai', 'cancelled'].includes(s)) return 'Completed';
  if (['running', 'active', 'on_hold', 'in progress'].includes(s)) return 'Running';
  return 'Draft';
}

export async function renderProjectMgmtPage(container) {
  let activeId = null;
  let activeTab = 'milestones';
  let searchQuery = '';
  let hideCompleted = false;
  let boardCollapsed = false;

  async function draw() {
    const projRes = await apiRequest('/api/v1/master-data/projects');
    const allProjects = projRes.data || [];
    const q = searchQuery.trim().toLowerCase();
    const filteredProjects = allProjects.filter((p) => {
      if (!q) return true;
      return `${p.code || ''} ${p.name || ''} ${p.location || ''}`.toLowerCase().includes(q);
    });

    if ((!activeId || !allProjects.some((p) => p.id === activeId)) && filteredProjects.length) {
      activeId = filteredProjects[0].id;
    }

    const stages = [
      { id: 'Draft', label: 'Draft', badge: 'badge-info', border: '#64748b' },
      { id: 'Running', label: 'Running', badge: 'badge-warning', border: '#d97706' },
      { id: 'Completed', label: 'Completed', badge: 'badge-success', border: '#16a34a' }
    ];

    let detailData = null;
    let pSum = { total_sent: 0, total_returned: 0, total_damaged_lost: 0, total_outstanding: 0, is_zero_settled: true };
    if (activeId) {
      try {
        const [sumRes, allocRes] = await Promise.all([
          apiRequest(`/api/v1/projects/${activeId}/summary`),
          apiRequest(`/api/v1/logistics/project-allocations?project_id=${encodeURIComponent(activeId)}`)
        ]);
        detailData = sumRes.data;
        pSum = (allocRes.data?.projectSummaries || [])[0] || pSum;
      } catch (_) {
        detailData = null;
      }
    }

    container.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <div class="toolbar" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong style="font-size:15px;">Project Pipeline (Drag &amp; Drop Status)</strong>
            <input type="text" id="pm-board-search" class="inline-input" style="width:240px;" placeholder="Cari kode / nama / lokasi proyek..." value="${escapeHtml(searchQuery)}" />
            <label style="font-size:12px;display:inline-flex;align-items:center;gap:4px;cursor:pointer;">
              <input type="checkbox" id="pm-hide-completed" ${hideCompleted ? 'checked' : ''} /> Sembunyikan Completed
            </label>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn btn-sm" id="pm-toggle-board-btn">${boardCollapsed ? 'Tampilkan Board' : 'Minimize Board'}</button>
            <button type="button" class="btn btn-sm btn-primary" id="pm-new-project-btn">${iconHtml('plus', 13)} Proyek Baru</button>
          </div>
        </div>
        ${boardCollapsed ? '' : `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;align-items:start;">
          ${stages.map((st) => {
            const colItems = filteredProjects.filter((p) => normalizeProjectStage(p.status) === st.id);
            const visibleItems = (st.id === 'Completed' && hideCompleted) ? [] : colItems;
            return `
              <div class="pm-kanban-col" data-stage="${st.id}" style="background:var(--bg-muted);border:1px solid var(--border-color);border-top:3px solid ${st.border};border-radius:10px;padding:10px;min-height:170px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                  <strong style="font-size:13px;">${st.label}</strong>
                  <span class="badge ${st.badge}">${colItems.length}</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto;padding-right:2px;">
                  ${visibleItems.length ? visibleItems.map((p) => {
                    const isSel = p.id === activeId;
                    return `
                      <div class="pm-kanban-card" draggable="true" data-pid="${escapeHtml(p.id)}" data-stage="${st.id}" style="background:var(--bg-surface);border:${isSel ? '2px solid var(--accent)' : '1px solid var(--border-color)'};border-radius:7px;padding:7px 9px;cursor:grab;box-shadow:var(--shadow-sm);">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <div style="font-weight:700;font-size:12.5px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml((p.code ? p.code + ' — ' : '') + p.name)}">${escapeHtml(p.code ? p.code + ' — ' : '')}${escapeHtml(p.name)}</div>
                          <span style="font-size:11px;font-weight:600;color:var(--text-secondary);white-space:nowrap;">${formatIdr(p.budget || p.budget_amount || 0)}</span>
                        </div>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                          ${p.location ? escapeHtml(p.location) : 'Tanpa lokasi'}${(p.start_date || p.end_date) ? ` • ${escapeHtml(p.start_date || '-')} s/d ${escapeHtml(p.end_date || '-')}` : ''}
                        </div>
                      </div>
                    `;
                  }).join('') : `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:14px 8px;border:1px dashed var(--border-color);border-radius:8px;">${st.id === 'Completed' && hideCompleted ? 'Kolom Completed disembunyikan (tetap bisa drop di sini)' : 'Seret kartu proyek ke sini'}</div>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>`}
      </div>

      ${detailData ? `
        <div class="card">
          <div class="toolbar">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <strong style="font-size:15px;">${escapeHtml(detailData.project.code ? detailData.project.code + ' — ' : '')}${escapeHtml(detailData.project.name)}</strong>
              <span class="badge ${normalizeProjectStage(detailData.project.status) === 'Completed' ? 'badge-success' : normalizeProjectStage(detailData.project.status) === 'Running' ? 'badge-warning' : 'badge-info'}">${escapeHtml(normalizeProjectStage(detailData.project.status))}</span>
              <span class="badge ${pSum.is_zero_settled ? 'badge-success' : 'badge-warning'}">
                ${pSum.is_zero_settled ? 'Tanggungan Alat/Barang: 0 (Settled)' : `Sisa Tanggungan Alat/Barang: ${pSum.total_outstanding}`}
              </span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span class="badge badge-info">Budget: ${formatIdr(detailData.project.budget || detailData.project.budget_amount || 0)}</span>
              <span class="badge badge-warning">Realisasi Biaya: ${formatIdr(detailData.totalExpenses || 0)}</span>
            </div>
          </div>
          <div class="tabs-bar">
            <button class="tab-pill ${activeTab === 'milestones' ? 'active' : ''}" data-pmtab="milestones">Milestones &amp; WBS</button>
            <button class="tab-pill ${activeTab === 'expenses' ? 'active' : ''}" data-pmtab="expenses">Project Expenses</button>
          </div>
          <div id="pm-dt-root"></div>
        </div>
      ` : `
        <div class="card">
          <p style="margin:0;color:var(--text-secondary);">Belum ada proyek dipilih. Klik <strong>+ Proyek Baru</strong> atau pilih salah satu kartu proyek di atas.</p>
        </div>
      `}
    `;

    const searchInput = container.querySelector('#pm-board-search');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        const caret = e.target.selectionStart;
        draw().then(() => {
          const inp = container.querySelector('#pm-board-search');
          if (inp) { inp.focus(); inp.setSelectionRange(caret, caret); }
        });
      };
    }

    const toggleBoardBtn = container.querySelector('#pm-toggle-board-btn');
    if (toggleBoardBtn) toggleBoardBtn.onclick = () => { boardCollapsed = !boardCollapsed; draw(); };
    const hideChk = container.querySelector('#pm-hide-completed');
    if (hideChk) hideChk.onchange = (e) => { hideCompleted = e.target.checked; draw(); };

    const newProjBtn = container.querySelector('#pm-new-project-btn');
    if (newProjBtn) {
      newProjBtn.onclick = () => openCreateProjectModal({
        onCreated: async (created) => { activeId = created?.id || null; await draw(); }
      });
    }

    let draggedPid = null;
    let draggedStage = null;
    container.querySelectorAll('.pm-kanban-card').forEach((card) => {
      card.onclick = () => {
        activeId = card.dataset.pid;
        draw();
      };
      card.addEventListener('dragstart', (e) => {
        draggedPid = card.dataset.pid;
        draggedStage = card.dataset.stage;
        card.style.opacity = '0.5';
        if (e.dataTransfer) e.dataTransfer.setData('text/plain', draggedPid);
      });
      card.addEventListener('dragend', () => {
        card.style.opacity = '1';
      });
    });

    container.querySelectorAll('.pm-kanban-col').forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.style.outline = '2px dashed var(--accent)';
      });
      col.addEventListener('dragleave', () => {
        col.style.outline = '';
      });
      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.style.outline = '';
        const targetStage = col.dataset.stage;
        const pid = draggedPid || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
        if (!pid || !targetStage || targetStage === draggedStage) return;
        try {
          await apiRequest(`/api/v1/master-data/projects/${encodeURIComponent(pid)}`, {
            method: 'PUT',
            body: { status: targetStage }
          });
          showToast(`Status proyek dipindahkan ke ${targetStage}`, 'success');
          activeId = pid;
          await draw();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    container.querySelectorAll('[data-pmtab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.pmtab; draw(); };
    });

    if (detailData) {
      const dtRoot = container.querySelector('#pm-dt-root');
      if (activeTab === 'milestones') {
        renderInlineDataTable(dtRoot, {
          title: 'Milestones & WBS Proyek',
          model: 'project_milestones',
          columns: [
            { key: 'title', label: 'Milestone' },
            { key: 'target_date', label: 'Target', type: 'date' },
            { key: 'progress_pct', label: 'Progress (%)', type: 'number' },
            { key: 'status', label: 'Status', editable: false, type: 'select', options: ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved', 'Cancelled'], render: (v) => `<span class="badge badge-info">${escapeHtml(v || 'Planned')}</span>` }
          ],
          rows: detailData.milestones || [],
          onCreateRow: async (payload) => {
            await apiRequest(`/api/v1/projects/${activeId}/milestones`, {
              method: 'POST',
              body: { title: payload.title || 'Milestone Baru', target_date: payload.target_date || new Date().toISOString().slice(0, 10), progress_pct: Number(payload.progress_pct || 0) }
            });
            await draw();
          }
        });
      } else {
        renderInlineDataTable(dtRoot, {
          title: 'Biaya & Pengeluaran Proyek',
          model: 'project_expenses',
          columns: [
            { key: 'expense_date', label: 'Tanggal', type: 'date' },
            { key: 'category', label: 'Kategori', type: 'select', options: ['Material', 'Tools', 'Consumables', 'Transport', 'Subcontractor', 'Operasional'] },
            { key: 'description', label: 'Keterangan' },
            { key: 'amount', label: 'Nominal', type: 'number', render: (v) => formatIdr(v) }
          ],
          rows: detailData.expenses || [],
          onCreateRow: async (payload) => {
            await apiRequest(`/api/v1/projects/${activeId}/expenses`, {
              method: 'POST',
              body: {
                expense_date: payload.expense_date || new Date().toISOString().slice(0, 10),
                category: payload.category || 'Operasional',
                description: payload.description || 'Biaya Proyek',
                amount: Number(payload.amount || 0)
              }
            });
            await draw();
          }
        });
      }
    }
  }

  await draw();
}

export async function launchTransferSuratJalanModal({ defaultType = 'Internal Transfer', onCreated } = {}) {
  const [catRes, whRes, projRes, custRes, drvRes, vehRes] = await Promise.all([
    apiRequest('/api/v1/procurement/catalog'),
    apiRequest('/api/v1/master-data/warehouses'),
    apiRequest('/api/v1/master-data/projects'),
    apiRequest('/api/v1/master-data/customers'),
    apiRequest('/api/v1/master-data/drivers'),
    apiRequest('/api/v1/master-data/vehicles')
  ]);
  openOutboundSjModal({
    catalog: catRes.data || [],
    warehouses: whRes.data || [],
    projects: projRes.data || [],
    customers: custRes.data || [],
    drivers: drvRes.data || [],
    vehicles: vehRes.data || [],
    defaultType,
    onCreated: async () => { if (onCreated) await onCreated(); }
  });
}

export async function launchReturnModal({ projectId = '', onReturned } = {}) {
  const [projRes, allocRes, whRes, drvRes, vehRes] = await Promise.all([
    apiRequest('/api/v1/master-data/projects'),
    apiRequest('/api/v1/logistics/project-allocations'),
    apiRequest('/api/v1/master-data/warehouses'),
    apiRequest('/api/v1/master-data/drivers'),
    apiRequest('/api/v1/master-data/vehicles')
  ]);
  openProjectReturnModal({
    projectId,
    projects: projRes.data || [],
    allocations: (allocRes.data && allocRes.data.allocations) || [],
    warehouses: whRes.data || [],
    drivers: drvRes.data || [],
    vehicles: vehRes.data || [],
    onReturned: async () => { if (onReturned) await onReturned(); }
  });
}
