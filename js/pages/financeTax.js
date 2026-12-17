import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';
import { openPrintPreviewModal, formatIdr } from '../components/printPreviewModal.js';
import { escapeHtml, iconHtml } from '../utils.js';

function openInvoicePayModal(row, onPaid) {
  const remaining = Math.max(0, Number(row.grand_total || 0) - Number(row.paid_amount || 0));
  const payType = row.invoice_type === 'AR' ? 'Customer Receipt' : 'Vendor Payment';
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-card" style="width:min(480px,95vw);">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong>${row.invoice_type === 'AP' ? 'Bayar Vendor Bill (AP)' : 'Terima Pembayaran (AR)'} — ${escapeHtml(row.invoice_number)}</strong>
        <button type="button" class="btn btn-sm pay-close">&times;</button>
      </div>
      <div style="padding:16px;display:flex;flex-direction:column;gap:10px;">
        <div style="font-size:12.5px;color:var(--text-secondary);">
          Partner: <strong>${escapeHtml(row.partner_name || '-')}</strong> &bull; Sisa Tagihan: <strong>${formatIdr(remaining)}</strong>
        </div>
        <div class="form-group">
          <label>Nominal Pembayaran (Rp)</label>
          <input type="number" id="pay-amount" class="inline-input" min="1" step="any" value="${remaining}" />
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>Metode Pembayaran</label>
            <select id="pay-method" class="inline-input">
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash / Tunai</option>
              <option value="Giro / Cek">Giro / Cek</option>
              <option value="QRIS / VA">QRIS / Virtual Account</option>
            </select>
          </div>
          <div class="form-group">
            <label>Tanggal Bayar</label>
            <input type="date" id="pay-date" class="inline-input" value="${new Date().toISOString().slice(0, 10)}" />
          </div>
        </div>
        <div class="form-group">
          <label>No. Referensi / Bukti Transfer</label>
          <input type="text" id="pay-ref" class="inline-input" value="${escapeHtml(row.invoice_number)}" />
        </div>
        <div class="form-group">
          <label>Catatan</label>
          <input type="text" id="pay-notes" class="inline-input" value="Pembayaran ${escapeHtml(row.invoice_number)} (${escapeHtml(row.partner_name || '')})" />
        </div>
      </div>
      <div style="padding:10px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-sm pay-close">Batal</button>
        <button type="button" class="btn btn-sm btn-success pay-submit">${iconHtml('check', 13)} Proses Pembayaran</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelectorAll('.pay-close').forEach((b) => { b.onclick = () => overlay.remove(); });
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.querySelector('.pay-submit').onclick = async () => {
    const amount = Number(overlay.querySelector('#pay-amount').value || 0);
    if (amount <= 0) return showToast('Nominal pembayaran harus > 0', 'error');
    try {
      await apiRequest('/api/v1/finance/payments', {
        method: 'POST',
        body: {
          payment_type: payType,
          invoice_id: row.id,
          partner_name: row.partner_name || '',
          amount,
          payment_method: overlay.querySelector('#pay-method').value,
          payment_date: overlay.querySelector('#pay-date').value,
          reference_no: overlay.querySelector('#pay-ref').value,
          notes: overlay.querySelector('#pay-notes').value
        }
      });
      showToast('Pembayaran dicatat & jurnal otomatis terposting', 'success');
      overlay.remove();
      if (onPaid) await onPaid();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

export async function renderFinanceTaxPage(container) {
  let activeTab = 'invoices';

  async function draw() {
    const [invRes, payRes, jrnRes, stmtRes, taxRes, reconRes, faRes] = await Promise.all([
      apiRequest('/api/v1/finance/invoices'),
      apiRequest('/api/v1/finance/payments'),
      apiRequest('/api/v1/finance/journals'),
      apiRequest('/api/v1/finance/statements'),
      apiRequest('/api/v1/finance/tax-register'),
      apiRequest('/api/v1/finance/reconciliations'),
      apiRequest('/api/v1/finance/fixed-assets')
    ]);
    const invoices = invRes.data || [];
    const payments = payRes.data || [];
    const journals = jrnRes.data || [];
    const statements = stmtRes.data || {};
    const taxData = taxRes.data || {};
    const taxReg = Array.isArray(taxData) ? taxData : (taxData.transactions || []);
    const taxSummary = taxData.summary || {};
    const recons = reconRes.data || [];
    const fixedAssets = faRes.data || [];

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'invoices' ? 'active' : ''}" data-ftab="invoices">Invoices (AR/AP)</button>
          <button class="tab-pill ${activeTab === 'payments' ? 'active' : ''}" data-ftab="payments">Payments</button>
          <button class="tab-pill ${activeTab === 'journals' ? 'active' : ''}" data-ftab="journals">General Journal</button>
          <button class="tab-pill ${activeTab === 'tax' ? 'active' : ''}" data-ftab="tax">Tax Register (PPN/PPh)</button>
          <button class="tab-pill ${activeTab === 'statements' ? 'active' : ''}" data-ftab="statements">P&amp;L / Balance Sheet</button>
          <button class="tab-pill ${activeTab === 'recon' ? 'active' : ''}" data-ftab="recon">Bank Reconciliation (${recons.length})</button>
          <button class="tab-pill ${activeTab === 'assets' ? 'active' : ''}" data-ftab="assets">Fixed Assets &amp; Depresiasi (${fixedAssets.length})</button>
        </div>
        <div id="fin-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-ftab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.ftab; draw(); };
    });

    const dtRoot = container.querySelector('#fin-dt-root');
    if (activeTab === 'invoices') {
      renderInlineDataTable(dtRoot, {
        title: 'Customer Invoices (AR) & Vendor Bills (AP)',
        model: 'invoices',
        columns: [
          { key: 'invoice_number', label: 'No. Invoice', editable: false },
          { key: 'invoice_type', label: 'Tipe', type: 'select', options: ['AR', 'AP'] },
          { key: 'partner_name', label: 'Partner (Customer/Vendor)' },
          { key: 'subtotal', label: 'Subtotal', type: 'number', render: (v) => formatIdr(v) },
          { key: 'tax_amount', label: 'Pajak', type: 'number', editable: false, render: (v) => formatIdr(v) },
          { key: 'grand_total', label: 'Grand Total', type: 'number', editable: false, render: (v) => formatIdr(v) },
          { key: 'status', label: 'Status', type: 'select', options: ['Unpaid', 'Partial', 'Paid', 'Cancelled'], render: (v) => `<span class="badge ${v === 'Paid' ? 'badge-success' : 'badge-info'}">${escapeHtml(v || 'Unpaid')}</span>` }
        ],
        rows: invoices,
        searchPlaceholder: 'Cari invoice...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              openPrintPreviewModal({
                title: row.invoice_type === 'AP' ? 'Vendor Bill (AP)' : 'Customer Invoice (AR)',
                docType: row.invoice_type === 'AP' ? 'VENDOR BILL (AP)' : 'INVOICE (AR)',
                docNumber: row.invoice_number,
                docDate: row.invoice_date || row.created_at,
                status: row.status || 'Unpaid',
                metaPairs: [
                  { label: 'No. Invoice', value: row.invoice_number },
                  { label: 'Tipe', value: row.invoice_type || 'AR' },
                  { label: 'Partner', value: row.partner_name || '-' },
                  { label: 'Jatuh Tempo', value: row.due_date || '-' }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'description', label: 'Keterangan Tagihan' },
                  { key: 'subtotal', label: 'DPP / Subtotal', align: 'right', format: (v) => formatIdr(v) },
                  { key: 'tax_amount', label: 'Pajak (PPN)', align: 'right', format: (v) => formatIdr(v) },
                  { key: 'grand_total', label: 'Total Tagihan', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: [{
                  description: `Tagihan ${row.invoice_type || 'AR'} - ${row.partner_name || ''}`,
                  subtotal: row.subtotal,
                  tax_amount: row.tax_amount,
                  grand_total: row.grand_total
                }],
                summaryPairs: [
                  { label: 'Subtotal', value: formatIdr(row.subtotal) },
                  { label: 'Pajak', value: formatIdr(row.tax_amount) },
                  { label: 'Grand Total', value: formatIdr(row.grand_total), highlight: true },
                  { label: 'Sudah Dibayar', value: formatIdr(row.paid_amount || 0) }
                ],
                signatures: [{ role: 'Finance / Accounting' }, { role: 'Disetujui Oleh' }]
              });
            }
          },
          {
            label: 'Bayar',
            icon: 'check',
            onClick: (row) => {
              if (row.status === 'Paid') return showToast('Invoice sudah lunas', 'info');
              openInvoicePayModal(row, draw);
            }
          }
        ],
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/finance/invoices', {
            method: 'POST',
            body: {
              invoice_type: payload.invoice_type || 'AR',
              partner_name: payload.partner_name || 'Customer',
              subtotal: Number(payload.subtotal || 1000000),
              tax_rate: 11
            }
          });
          await draw();
        }
      });
    } else if (activeTab === 'payments') {
      renderInlineDataTable(dtRoot, {
        title: 'Payments & Receipts',
        model: 'payments',
        columns: [
          { key: 'payment_number', label: 'No. Pembayaran', editable: false },
          { key: 'payment_type', label: 'Tipe', type: 'select', options: ['Customer Receipt', 'Vendor Payment', 'Cash In', 'Cash Out'] },
          { key: 'partner_name', label: 'Partner' },
          { key: 'amount', label: 'Nominal', type: 'number', render: (v) => formatIdr(v) },
          { key: 'payment_date', label: 'Tanggal', type: 'date' }
        ],
        rows: payments,
        searchPlaceholder: 'Cari pembayaran...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              openPrintPreviewModal({
                title: 'Bukti Pembayaran / Kwitansi',
                docType: row.payment_type === 'Vendor Payment' ? 'PAYMENT VOUCHER' : 'OFFICIAL RECEIPT',
                docNumber: row.payment_number,
                docDate: row.payment_date || row.created_at,
                status: 'Posted',
                metaPairs: [
                  { label: 'No. Pembayaran', value: row.payment_number },
                  { label: 'Tipe', value: row.payment_type || '-' },
                  { label: 'Partner', value: row.partner_name || '-' },
                  { label: 'Metode / Ref', value: `${row.payment_method || 'Transfer'} (${row.reference_no || '-'})` }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'description', label: 'Keterangan Pembayaran' },
                  { key: 'amount', label: 'Nominal', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: [{ description: row.notes || `Pembayaran ${row.payment_type || ''} - ${row.partner_name || ''}`, amount: row.amount }],
                summaryPairs: [{ label: 'Total Dibayarkan', value: formatIdr(row.amount), highlight: true }],
                signatures: [{ role: 'Kasir / Finance' }, { role: 'Penerima' }]
              });
            }
          }
        ]
      });
    } else if (activeTab === 'journals') {
      renderInlineDataTable(dtRoot, {
        title: 'Double-Entry General Journal (Immutable + Reversal)',
        model: 'journal_entries',
        columns: [
          { key: 'journal_number', label: 'No. Jurnal', editable: false },
          { key: 'entry_date', label: 'Tanggal', type: 'date' },
          { key: 'description', label: 'Keterangan' },
          { key: 'total_debit', label: 'Total Debit', type: 'number', editable: false, render: (v) => formatIdr(v) },
          { key: 'total_credit', label: 'Total Credit', type: 'number', editable: false, render: (v) => formatIdr(v) },
          { key: 'status', label: 'Status', editable: false, render: (v) => `<span class="badge ${v === 'Reversed' ? 'badge-warning' : 'badge-success'}">${escapeHtml(v || 'Posted')}</span>` }
        ],
        rows: journals,
        searchPlaceholder: 'Cari jurnal...',
        customActions: [
          {
            label: 'Print / PDF',
            icon: 'print',
            onClick: (row) => {
              openPrintPreviewModal({
                title: 'Voucher Jurnal Umum',
                docType: 'JOURNAL VOUCHER',
                docNumber: row.journal_number,
                docDate: row.entry_date,
                status: row.status || 'Posted',
                metaPairs: [
                  { label: 'No. Jurnal', value: row.journal_number },
                  { label: 'Sumber', value: row.source_type || 'MANUAL' },
                  { label: 'Keterangan', value: row.description || '-' }
                ],
                columns: [
                  { key: '__no', label: 'No', align: 'center', width: '40px' },
                  { key: 'account_code', label: 'Kode Akun', width: '90px' },
                  { key: 'account_name', label: 'Nama Akun' },
                  { key: 'description', label: 'Catatan' },
                  { key: 'debit', label: 'Debit', align: 'right', format: (v) => formatIdr(v) },
                  { key: 'credit', label: 'Credit', align: 'right', format: (v) => formatIdr(v) }
                ],
                rows: row.lines || [],
                summaryPairs: [
                  { label: 'Total Debit', value: formatIdr(row.total_debit) },
                  { label: 'Total Credit', value: formatIdr(row.total_credit), highlight: true }
                ],
                signatures: [{ role: 'Accounting' }, { role: 'Finance Manager' }]
              });
            }
          },
          {
            label: 'Reverse',
            onClick: async (row) => {
              await apiRequest(`/api/v1/finance/journals/${row.id}/reverse`, { method: 'POST', body: {} });
              showToast('Jurnal pembalik (Reversal) dibuat', 'success');
              await draw();
            }
          }
        ]
      });
    } else if (activeTab === 'tax') {
      const ppnOut = Number(taxSummary.outputTax || 0);
      const ppnIn = Number(taxSummary.inputTax || 0);
      const ppnNet = Number(taxSummary.netPayable ?? (ppnOut - ppnIn));
      dtRoot.innerHTML = `
        <div class="kpi-grid" style="margin-bottom:16px;">
          <div class="kpi-card"><div class="kpi-label">PPN Keluaran (Output VAT)</div><div class="kpi-value">${formatIdr(ppnOut)}</div></div>
          <div class="kpi-card"><div class="kpi-label">PPN Masukan (Input VAT)</div><div class="kpi-value">${formatIdr(ppnIn)}</div></div>
          <div class="kpi-card"><div class="kpi-label">${ppnNet >= 0 ? 'PPN Kurang Bayar' : 'PPN Lebih Bayar'}</div><div class="kpi-value">${formatIdr(Math.abs(ppnNet))}</div></div>
          <div class="kpi-card"><div class="kpi-label">Withholding (PPh)</div><div class="kpi-value">${formatIdr(taxSummary.withholdingTax || 0)}</div></div>
        </div>
        <div id="tax-dt-inner"></div>
      `;
      renderInlineDataTable(dtRoot.querySelector('#tax-dt-inner'), {
        title: 'Tax Transaction Register (PPN & PPh)',
        model: 'tax_transactions',
        extraButtons: [
          {
            label: 'Print / PDF Rekap Pajak (SPT)',
            icon: 'print',
            onClick: () => openPrintPreviewModal({
              title: 'Laporan Tax Register & Rekap PPN / PPh',
              docType: 'TAX RECONCILIATION REPORT',
              docNumber: 'TAX-' + new Date().toISOString().slice(0, 10),
              docDate: new Date().toISOString().slice(0, 10),
              orientation: 'landscape',
              metaPairs: [
                { label: 'PPN Keluaran (Output)', value: formatIdr(ppnOut) },
                { label: 'PPN Masukan (Input)', value: formatIdr(ppnIn) },
                { label: ppnNet >= 0 ? 'PPN Kurang Bayar' : 'PPN Lebih Bayar', value: formatIdr(Math.abs(ppnNet)) },
                { label: 'Total Withholding (PPh)', value: formatIdr(taxSummary.withholdingTax || 0) }
              ],
              columns: [
                { key: '__no', label: 'No', align: 'center', width: '40px' },
                { key: 'tx_date', label: 'Tanggal' },
                { key: 'tax_invoice_number', label: 'No. Faktur Pajak' },
                { key: 'tax_category', label: 'Kategori' },
                { key: 'tax_code', label: 'Kode Pajak' },
                { key: 'partner_name', label: 'Partner' },
                { key: 'base_amount', label: 'DPP', align: 'right', format: (v) => formatIdr(v) },
                { key: 'tax_amount', label: 'Nominal Pajak', align: 'right', format: (v) => formatIdr(v) }
              ],
              rows: taxReg,
              summaryPairs: [
                { label: 'Total DPP', value: formatIdr(taxReg.reduce((a, b) => a + Number(b.base_amount || 0), 0)) },
                { label: 'Net PPN Terutang', value: formatIdr(ppnNet), highlight: true }
              ],
              signatures: [{ role: 'Tax Officer' }, { role: 'Finance Manager' }]
            })
          }
        ],
        columns: [
          { key: 'tx_date', label: 'Tanggal', type: 'date' },
          { key: 'tax_invoice_number', label: 'No. Faktur' },
          { key: 'tax_category', label: 'Kategori' },
          { key: 'tax_code', label: 'Kode' },
          { key: 'partner_name', label: 'Partner' },
          { key: 'base_amount', label: 'DPP', type: 'number', render: (v) => formatIdr(v) },
          { key: 'tax_amount', label: 'Nominal Pajak', type: 'number', render: (v) => formatIdr(v) }
        ],
        rows: taxReg,
        searchPlaceholder: 'Cari transaksi pajak...'
      });
    } else if (activeTab === 'recon') {
      renderInlineDataTable(dtRoot, {
        title: 'Rekonsiliasi Bank Otomatis (Bank Statement Matching)',
        model: 'bank_reconciliations',
        extraButtons: [
          {
            label: 'Auto-Match Payments',
            icon: 'check',
            onClick: async () => {
              const res = await apiRequest('/api/v1/finance/reconciliations/auto-match', { method: 'POST', body: {} });
              showToast(`${res.data.matchedCount} mutasi berhasil dicocokkan otomatis`, 'success');
              await draw();
            }
          }
        ],
        columns: [
          { key: 'statement_date', label: 'Tanggal Mutasi', type: 'date' },
          { key: 'bank_account', label: 'Rekening Bank' },
          { key: 'reference', label: 'Referensi' },
          { key: 'description', label: 'Keterangan' },
          { key: 'amount', label: 'Nominal', type: 'number', render: (v) => formatIdr(v) },
          { key: 'status', label: 'Status', editable: false, render: (v) => `<span class="badge ${v === 'matched' ? 'badge-success' : 'badge-warning'}">${escapeHtml(v || 'unmatched')}</span>` }
        ],
        rows: recons,
        searchPlaceholder: 'Cari mutasi bank...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/finance/reconciliations', {
            method: 'POST',
            body: {
              statement_date: payload.statement_date || new Date().toISOString().slice(0, 10),
              bank_account: payload.bank_account || 'Bank Mandiri Giro',
              reference: payload.reference || `TRF-${Date.now().toString().slice(-5)}`,
              description: payload.description || 'Mutasi Rekening Koran',
              amount: Number(payload.amount || 1000000)
            }
          });
          await draw();
        }
      });
    } else if (activeTab === 'assets') {
      renderInlineDataTable(dtRoot, {
        title: 'Fixed Assets & Depresiasi Garis Lurus',
        model: 'fixed_assets',
        columns: [
          { key: 'asset_code', label: 'Kode Aset' },
          { key: 'name', label: 'Nama Aset Tetap' },
          { key: 'category', label: 'Kategori' },
          { key: 'acquisition_cost', label: 'Harga Perolehan', type: 'number', render: (v) => formatIdr(v) },
          { key: 'useful_life_months', label: 'Umur (Bln)', type: 'number' },
          { key: 'accumulated_depreciation', label: 'Akum. Depresiasi', editable: false, render: (v) => formatIdr(v) },
          { key: 'book_value', label: 'Nilai Buku', editable: false, render: (_, r) => formatIdr(Math.max(0, Number(r.acquisition_cost || 0) - Number(r.accumulated_depreciation || 0))) }
        ],
        rows: fixedAssets,
        searchPlaceholder: 'Cari aset tetap...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/finance/fixed-assets', {
            method: 'POST',
            body: {
              asset_code: payload.asset_code || `FA-${Date.now().toString().slice(-5)}`,
              name: payload.name || 'Kendaraan / Mesin Operasional',
              category: payload.category || 'Equipment',
              acquisition_cost: Number(payload.acquisition_cost || 12000000),
              useful_life_months: Number(payload.useful_life_months || 48)
            }
          });
          await draw();
        },
        customActions: [
          {
            label: 'Depresiasi 1 Bln',
            icon: 'next',
            onClick: async (row) => {
              try {
                await apiRequest(`/api/v1/finance/fixed-assets/${row.id}/depreciate`, { method: 'POST', body: {} });
                showToast('Depresiasi bulanan diposting ke General Journal', 'success');
                await draw();
              } catch (err) { showToast(err.message, 'error'); }
            }
          }
        ]
      });
    } else {
      const pl = statements.profitAndLoss || {};
      const bs = statements.balanceSheet || {};
      const tb = statements.trialBalance || [];
      dtRoot.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <h3 style="margin:0;font-size:15px;">Laporan Keuangan Global (Profit &amp; Loss, Balance Sheet &amp; Trial Balance)</h3>
          <button class="btn btn-primary btn-sm" id="btn-print-stmt">${iconHtml('print', 14)} Print / Preview PDF Laporan Keuangan</button>
        </div>
        <div class="kpi-grid" style="margin-bottom:16px;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));">
          <div class="kpi-card kpi-card--stacked" title="${formatIdr(pl.revenue || 0)}"><div class="kpi-label">Pendapatan (Revenue)</div><div class="kpi-value">${formatIdr(pl.revenue || 0)}</div></div>
          <div class="kpi-card kpi-card--stacked" title="${formatIdr(pl.expense || 0)}"><div class="kpi-label">Beban (Expenses)</div><div class="kpi-value">${formatIdr(pl.expense || 0)}</div></div>
          <div class="kpi-card kpi-card--stacked" title="${formatIdr(pl.netProfit || 0)}"><div class="kpi-label">Laba Bersih (Net Profit)</div><div class="kpi-value">${formatIdr(pl.netProfit || 0)}</div></div>
          <div class="kpi-card kpi-card--stacked" title="${formatIdr(bs.assets || 0)}"><div class="kpi-label">Total Aset (Balance Sheet)</div><div class="kpi-value">${formatIdr(bs.assets || 0)}</div></div>
          <div class="kpi-card kpi-card--stacked" title="${formatIdr(bs.liabilities || 0)}"><div class="kpi-label">Kewajiban (Liabilities)</div><div class="kpi-value">${formatIdr(bs.liabilities || 0)}</div></div>
          <div class="kpi-card kpi-card--stacked" title="${formatIdr(bs.equity || 0)}"><div class="kpi-label">Ekuitas (Equity)</div><div class="kpi-value">${formatIdr(bs.equity || 0)}</div></div>
        </div>
        <div id="tb-table-root"></div>
      `;
      renderInlineDataTable(dtRoot.querySelector('#tb-table-root'), {
        title: 'Neraca Saldo (Trial Balance)',
        model: 'accounts',
        columns: [
          { key: 'code', label: 'Kode Akun', editable: false },
          { key: 'name', label: 'Nama Akun', editable: false },
          { key: 'account_type', label: 'Tipe', editable: false },
          { key: 'total_debit', label: 'Total Debit', editable: false, render: (v) => formatIdr(v) },
          { key: 'total_credit', label: 'Total Credit', editable: false, render: (v) => formatIdr(v) }
        ],
        rows: tb,
        searchPlaceholder: 'Cari akun COA...'
      });

      dtRoot.querySelector('#btn-print-stmt').onclick = () => {
        openPrintPreviewModal({
          title: 'Laporan Keuangan Global (P&L, Neraca & Trial Balance)',
          docType: 'FINANCIAL STATEMENT & TRIAL BALANCE',
          docNumber: 'FIN-' + new Date().toISOString().slice(0, 10),
          docDate: new Date().toISOString().slice(0, 10),
          orientation: 'landscape',
          metaPairs: [
            { label: 'Total Pendapatan', value: formatIdr(pl.revenue || 0) },
            { label: 'Total Beban', value: formatIdr(pl.expense || 0) },
            { label: 'Laba Bersih (Net Profit)', value: formatIdr(pl.netProfit || 0) },
            { label: 'Total Aset / Kewajiban', value: `${formatIdr(bs.assets || 0)} / ${formatIdr(bs.liabilities || 0)}` }
          ],
          columns: [
            { key: 'code', label: 'Kode Akun', width: '90px' },
            { key: 'name', label: 'Nama Akun' },
            { key: 'account_type', label: 'Kategori', width: '110px' },
            { key: 'total_debit', label: 'Debit', align: 'right', format: (v) => formatIdr(v) },
            { key: 'total_credit', label: 'Credit', align: 'right', format: (v) => formatIdr(v) }
          ],
          rows: tb,
          summaryPairs: [
            { label: 'Net Profit (Laba Bersih)', value: formatIdr(pl.netProfit || 0), highlight: true },
            { label: 'Total Aset', value: formatIdr(bs.assets || 0) }
          ],
          signatures: [{ role: 'Akuntan' }, { role: 'Direktur Keuangan' }]
        });
      };
    }
  }

  await draw();
}
