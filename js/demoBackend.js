import { DEMO_REGISTRY, DEMO_ERP_META, DEMO_DEFAULT_ERP_CONFIG } from './demoMeta.js';

const STORE_KEY = 'karyaone_demo_store_v1';

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

const MODULES = [
  'dashboard', 'users', 'roles', 'company', 'master_data', 'audit',
  'crm', 'sales', 'procurement', 'inventory', 'tools', 'consumables',
  'workshop', 'fleet', 'project', 'delivery', 'finance', 'accounting', 'tax', 'reports'
];
const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'reject', 'export', 'print', 'manage_settings'];

function buildInitialStore() {
  const permissions = [];
  const permMap = {};
  for (const mod of MODULES) {
    for (const act of ACTIONS) {
      const id = `perm-${mod}-${act}`;
      permissions.push({ id, module: mod, action: act, description: `${act} on ${mod}` });
      permMap[`${mod}:${act}`] = id;
    }
  }

  const roles = [
    { id: 'role-super_admin', code: 'super_admin', name: 'Super Administrator', description: 'Akses penuh seluruh sistem', is_system: 1, is_active: 1 },
    { id: 'role-admin', code: 'admin', name: 'Administrator', description: 'Administrator operasional perusahaan', is_system: 1, is_active: 1 },
    { id: 'role-procurement_manager', code: 'procurement_manager', name: 'Procurement Manager', description: 'Manajer Pengadaan', is_system: 1, is_active: 1 },
    { id: 'role-procurement_staff', code: 'procurement_staff', name: 'Procurement Staff', description: 'Staf Pembelian', is_system: 1, is_active: 1 },
    { id: 'role-finance_manager', code: 'finance_manager', name: 'Finance Manager', description: 'Manajer Keuangan & Akuntansi', is_system: 1, is_active: 1 },
    { id: 'role-warehouse_staff', code: 'warehouse_staff', name: 'Warehouse Staff', description: 'Staf Gudang', is_system: 1, is_active: 1 },
    { id: 'role-read_only', code: 'read_only', name: 'Read Only User', description: 'Akses baca saja', is_system: 1, is_active: 1 }
  ];

  const role_permissions = {};
  role_permissions['role-super_admin'] = permissions.map((p) => p.id);
  role_permissions['role-admin'] = permissions.map((p) => p.id);
  role_permissions['role-read_only'] = MODULES.map((m) => permMap[`${m}:view`]);
  role_permissions['role-procurement_manager'] = [
    'procurement:view', 'procurement:create', 'procurement:edit', 'procurement:approve', 'procurement:export',
    'dashboard:view', 'master_data:view', 'inventory:view', 'inventory:create', 'reports:view'
  ].map((k) => permMap[k]).filter(Boolean);
  role_permissions['role-procurement_staff'] = [
    'procurement:view', 'procurement:create', 'master_data:view', 'dashboard:view'
  ].map((k) => permMap[k]).filter(Boolean);
  role_permissions['role-finance_manager'] = [
    'finance:view', 'finance:create', 'finance:edit', 'accounting:view', 'accounting:create', 'accounting:edit', 'accounting:approve',
    'tax:view', 'reports:view', 'dashboard:view', 'master_data:view'
  ].map((k) => permMap[k]).filter(Boolean);
  role_permissions['role-warehouse_staff'] = [
    'inventory:view', 'inventory:create', 'tools:view', 'tools:create', 'consumables:view', 'consumables:create',
    'workshop:view', 'workshop:create', 'master_data:view', 'dashboard:view'
  ].map((k) => permMap[k]).filter(Boolean);

  const users = [
    { id: 'usr-admin', username: 'admin', email: 'admin@karyaone-demo.local', full_name: 'Administrator Demo', role_id: 'role-super_admin', password: 'demo', theme_preference: 'light', is_active: 1 },
    { id: 'usr-proc', username: 'procurement', email: 'procurement@karyaone-demo.local', full_name: 'Budi Santoso', role_id: 'role-procurement_staff', password: 'demo', theme_preference: 'light', is_active: 1 },
    { id: 'usr-viewer', username: 'viewer', email: 'viewer@karyaone-demo.local', full_name: 'Auditor Demo', role_id: 'role-read_only', password: 'demo', theme_preference: 'light', is_active: 1 }
  ];

  const master = {
    branches: [{ id: 'br-1', code: 'BR-CLG', name: 'Cabang Utama Cilegon', address: 'Kawasan Industri Krakatau, Cilegon', phone: '0254-391001', manager_name: 'Administrator Demo' }],
    departments: [
      { id: 'dept-1', code: 'DEPT-OPS', name: 'Operasional & Proyek', description: 'Proyek, Workshop & Lapangan' },
      { id: 'dept-2', code: 'DEPT-FIN', name: 'Finance & Accounting', description: 'Keuangan & Pembukuan' },
      { id: 'dept-3', code: 'DEPT-PRC', name: 'Procurement', description: 'Pengadaan & Pembelian' }
    ],
    employees: [
      { id: 'emp-1', code: 'EMP-001', full_name: 'Budi Santoso', job_title: 'Staff Procurement', email: 'budi@karyaone-demo.local', phone: '0812-3456-7890', join_date: '2024-02-01' },
      { id: 'emp-2', code: 'EMP-002', full_name: 'Siti Rahma', job_title: 'Finance Officer', email: 'siti@karyaone-demo.local', phone: '0812-9876-5432', join_date: '2024-03-10' }
    ],
    customers: [
      { id: 'cust-1', code: 'CUST-001', name: 'PT Baja Nusantara', classification: 'Enterprise', email: 'purchasing@bajanusantara.co.id', phone: '021-5550101', address: 'Cilegon, Banten' },
      { id: 'cust-2', code: 'CUST-002', name: 'CV Karya Mandiri', classification: 'Regular', email: 'admin@karyamandiri.co.id', phone: '021-5550202', address: 'Serang, Banten' }
    ],
    vendors: [
      { id: 'vend-1', code: 'VND-001', name: 'PT Sinar Logam Abadi', category: 'Supplier', email: 'sales@sinarlogam.co.id', phone: '021-7770101', address: 'Tangerang' },
      { id: 'vend-2', code: 'VND-002', name: 'CV Teknik Jaya Perkasa', category: 'Fabricator', email: 'order@teknikjaya.co.id', phone: '0254-7770202', address: 'Cilegon' }
    ],
    subcontractors: [{ id: 'sub-1', code: 'SUB-001', name: 'CV Mitra Las', specialty: 'Welding & Piping', phone: '0813-1122-3344' }],
    contacts: [{ id: 'cnt-1', code: 'CNT-001', name: 'Andi Wijaya', company_name: 'PT Baja Nusantara', email: 'andi@bajanusantara.co.id', phone: '0811-2233-4455', is_primary: true }],
    projects: [
      { id: 'prj-1', code: 'PRJ-001', name: 'Fabrikasi Tanki 50KL', customer_id: 'cust-1', status: 'Active', start_date: '2026-01-10', end_date: '2026-06-30', budget_amount: 450000000 },
      { id: 'prj-2', code: 'PRJ-002', name: 'Maintenance Conveyor Line B', customer_id: 'cust-2', status: 'Active', start_date: '2026-02-01', end_date: '2026-05-15', budget_amount: 185000000 }
    ],
    project_sites: [{ id: 'site-1', code: 'SITE-01', name: 'Site Plant A Cilegon', project_id: 'prj-1', address: 'Kawasan Industri Krakatau' }],
    warehouses: [
      { id: 'wh-1', code: 'WH-01', name: 'Gudang Utama Cilegon', warehouse_type: 'Main', address: 'Jl. Raya Industri No. 88' },
      { id: 'wh-2', code: 'WH-02', name: 'Gudang Workshop', warehouse_type: 'Workshop', address: 'Area Fabrikasi B' }
    ],
    warehouse_locations: [{ id: 'loc-1', code: 'RAK-A1', name: 'Rak A1 - Plat & Besi', warehouse_id: 'wh-1' }],
    workshops: [{ id: 'ws-1', code: 'WS-01', name: 'Workshop Fabrikasi Utama', location: 'Cilegon' }],
    vehicles: [{ id: 'veh-1', code: 'TRK-01', plate_number: 'A 9012 KL', name: 'Mitsubishi Fuso Engkel', ownership_status: 'Owned', condition_status: 'Good' }],
    drivers: [{ id: 'drv-1', code: 'DRV-01', name: 'Hendra Gunawan', phone: '0815-4455-6677', license_number: 'SIM-B1-998877' }],
    tools: [
      { id: 'tl-1', code: 'TL-001', name: 'Mesin Las MIG 250A', category: 'Welding', status: 'Available', warehouse_id: 'wh-2', standard_cost: 6500000 },
      { id: 'tl-2', code: 'TL-002', name: 'Gerinda Tangan 4 Inch', category: 'Power Tool', status: 'Available', warehouse_id: 'wh-2', standard_cost: 850000 }
    ],
    equipment: [{ id: 'eq-1', code: 'EQ-001', name: 'Overhead Crane 5 Ton', status: 'Operational' }],
    consumables: [
      { id: 'cns-1', code: 'CNS-001', name: 'Kawat Las LB-52 3.2mm', uom_id: 'uom-kg', min_stock: 20, standard_price: 42000 },
      { id: 'cns-2', code: 'CNS-002', name: 'Mata Gerinda Potong 4"', uom_id: 'uom-pcs', min_stock: 50, standard_price: 8500 }
    ],
    product_categories: [
      { id: 'cat-1', code: 'CAT-STL', name: 'Baja & Plat' },
      { id: 'cat-2', code: 'CAT-PIP', name: 'Pipa & Fitting' }
    ],
    products: [
      { id: 'mat-1', code: 'MAT-001', name: 'Plat Baja Mild Steel 10mm', product_type: 'material', category_id: 'cat-1', uom_id: 'uom-lbr', standard_price: 1850000, min_stock: 10, reorder_level: 15, track_serial: 0, track_batch: 0 },
      { id: 'mat-2', code: 'MAT-002', name: 'Pipa Carbon Steel Sch 40 4"', product_type: 'material', category_id: 'cat-2', uom_id: 'uom-btg', standard_price: 920000, min_stock: 12, reorder_level: 20, track_serial: 0, track_batch: 0 },
      { id: 'mat-3', code: 'MAT-003', name: 'Cat Epoxy Primer Grey', product_type: 'goods', category_id: 'cat-1', uom_id: 'uom-pcs', standard_price: 340000, min_stock: 8, reorder_level: 12, track_serial: 0, track_batch: 0 }
    ],
    uoms: [
      { id: 'uom-pcs', code: 'PCS', name: 'Pieces', category: 'Unit' },
      { id: 'uom-kg', code: 'KG', name: 'Kilogram', category: 'Berat' },
      { id: 'uom-lbr', code: 'LBR', name: 'Lembar', category: 'Luas' },
      { id: 'uom-btg', code: 'BTG', name: 'Batang', category: 'Panjang' }
    ],
    currencies: [{ id: 'cur-idr', code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', exchange_rate: 1, is_base: 1 }],
    taxes: [
      { id: 'tax-ppn', code: 'PPN-11', name: 'PPN 11%', category: 'PPN', rate: 11, is_withholding: 0 },
      { id: 'tax-pph23', code: 'PPH-23', name: 'PPh 23 (2%)', category: 'PPh', rate: 2, is_withholding: 1 }
    ],
    payment_terms: [
      { id: 'pt-1', code: 'NET30', name: 'Net 30 Days', days: 30 },
      { id: 'pt-2', code: 'COD', name: 'Cash on Delivery', days: 0 }
    ],
    delivery_terms: [{ id: 'dt-1', code: 'FOT', name: 'Free On Truck' }],
    cost_centers: [{ id: 'cc-1', code: 'CC-OPS', name: 'Operasional Workshop' }],
    accounts: [
      { id: 'acc-1101', code: '1101', name: 'Kas & Bank Mandiri', account_type: 'asset', normal_balance: 'debit' },
      { id: 'acc-1201', code: '1201', name: 'Piutang Usaha', account_type: 'asset', normal_balance: 'debit' },
      { id: 'acc-1301', code: '1301', name: 'Persediaan Material', account_type: 'asset', normal_balance: 'debit' },
      { id: 'acc-2101', code: '2101', name: 'Hutang Usaha', account_type: 'liability', normal_balance: 'credit' },
      { id: 'acc-4101', code: '4101', name: 'Pendapatan Proyek & Jasa', account_type: 'revenue', normal_balance: 'credit' },
      { id: 'acc-5101', code: '5101', name: 'Beban Material & HPP', account_type: 'expense', normal_balance: 'debit' }
    ]
  };

  return {
    company: {
      id: 'comp-1', code: 'DEMO-01', name: 'PT KaryaONE Demo Indonesia', legal_name: 'PT KaryaONE Demo Indonesia',
      tax_number: '01.234.567.8-417.000', email: 'demo@karyaone-erp.local', phone: '0254-391000',
      website: 'https://karyaone-erp.local', address: 'Jl. Raya Industri No. 88, Cilegon, Banten',
      default_currency_code: 'IDR', timezone: 'Asia/Jakarta', report_header: 'PT KaryaONE Demo Indonesia',
      report_footer: 'Dokumen Simulasi — KaryaONE ERP Demo', logo_data: ''
    },
    erpConfig: JSON.parse(JSON.stringify(DEMO_DEFAULT_ERP_CONFIG)),
    sequences: [
      { id: 'seq-pr', document_type: 'PR', prefix: 'PR', format_pattern: '{PREFIX}-{YYYY}-{SEQ}', next_seq: 3 },
      { id: 'seq-po', document_type: 'PO', prefix: 'PO', format_pattern: '{PREFIX}-{YYYY}-{SEQ}', next_seq: 2 },
      { id: 'seq-so', document_type: 'SO', prefix: 'SO', format_pattern: '{PREFIX}-{YYYY}-{SEQ}', next_seq: 2 },
      { id: 'seq-sj', document_type: 'SJ', prefix: 'SJ', format_pattern: '{PREFIX}-{YYYY}-{SEQ}', next_seq: 2 },
      { id: 'seq-inv', document_type: 'INV', prefix: 'INV', format_pattern: '{PREFIX}-{YYYY}-{SEQ}', next_seq: 2 }
    ],
    permissions,
    roles,
    role_permissions,
    users,
    master,
    prs: [
      { id: 'pr-1', pr_number: 'PR-2026-0001', project_id: 'prj-1', project_name: 'Fabrikasi Tanki 50KL', request_date: today(), status: 'Approved', notes: 'Kebutuhan plat awal', total_amount: 18500000, items: [{ item_id: 'mat-1', item_name: 'Plat Baja Mild Steel 10mm', qty: 10, uom: 'LBR', unit_price: 1850000 }] },
      { id: 'pr-2', pr_number: 'PR-2026-0002', project_id: 'prj-2', project_name: 'Maintenance Conveyor Line B', request_date: today(), status: 'Submitted', notes: 'Penggantian pipa jalur B', total_amount: 4600000, items: [{ item_id: 'mat-2', item_name: 'Pipa Carbon Steel Sch 40 4"', qty: 5, uom: 'BTG', unit_price: 920000 }] }
    ],
    rfqs: [],
    pos: [
      { id: 'po-1', po_number: 'PO-2026-0001', vendor_id: 'vend-1', vendor_name: 'PT Sinar Logam Abadi', project_id: 'prj-1', project_name: 'Fabrikasi Tanki 50KL', order_date: today(), status: 'Approved', grand_total: 20535000, subtotal: 18500000, tax_amount: 2035000, items: [{ item_id: 'mat-1', item_name: 'Plat Baja Mild Steel 10mm', qty: 10, unit_price: 1850000 }] }
    ],
    grns: [],
    returns: [],
    crm_leads: [
      { id: 'lead-1', code: 'LD-001', title: 'Pengadaan Tanki Storage 20KL', company_name: 'PT Industri Kimia', contact_name: 'Rudi Hartono', status: 'Qualified', estimated_value: 220000000 }
    ],
    crm_opportunities: [
      { id: 'opp-1', code: 'OPP-001', title: 'Kontrak Maintenance Tahunan', customer_name: 'PT Baja Nusantara', stage: 'Proposal', expected_value: 350000000, probability: 65 }
    ],
    sales_quotations: [
      { id: 'sq-1', quote_number: 'SQ-2026-0001', customer_id: 'cust-1', customer_name: 'PT Baja Nusantara', quote_date: today(), status: 'Sent', grand_total: 499500000 }
    ],
    sales_orders: [
      { id: 'so-1', so_number: 'SO-2026-0001', customer_id: 'cust-1', customer_name: 'PT Baja Nusantara', project_name: 'Fabrikasi Tanki 50KL', order_date: today(), status: 'Confirmed', grand_total: 499500000 }
    ],
    stock_balance: [
      { id: 'sb-1', item_type: 'product', item_id: 'mat-1', item_code: 'MAT-001', item_name: 'Plat Baja Mild Steel 10mm', warehouse_id: 'wh-1', warehouse_name: 'Gudang Utama Cilegon', qty_on_hand: 24, status: 'OK' },
      { id: 'sb-2', item_type: 'product', item_id: 'mat-2', item_code: 'MAT-002', item_name: 'Pipa Carbon Steel Sch 40 4"', warehouse_id: 'wh-1', warehouse_name: 'Gudang Utama Cilegon', qty_on_hand: 8, status: 'LOW' },
      { id: 'sb-3', item_type: 'consumable', item_id: 'cns-1', item_code: 'CNS-001', item_name: 'Kawat Las LB-52 3.2mm', warehouse_id: 'wh-2', warehouse_name: 'Gudang Workshop', qty_on_hand: 45, status: 'OK' }
    ],
    stock_ledger: [
      { id: 'sl-1', txn_date: today(), txn_type: 'IN', item_code: 'MAT-001', item_name: 'Plat Baja Mild Steel 10mm', warehouse_name: 'Gudang Utama Cilegon', qty: 24, balance_after: 24, ref_no: 'GRN-2026-0001' }
    ],
    borrowings: [],
    scraps: [],
    opnames: [],
    work_orders: [],
    material_issues: [],
    surat_jalan: [],
    berita_acara: [],
    fleet_logs: [],
    project_allocations: [],
    invoices: [
      { id: 'inv-1', invoice_number: 'INV-2026-0001', invoice_type: 'AR', partner_name: 'PT Baja Nusantara', invoice_date: today(), due_date: today(), total_amount: 165000000, paid_amount: 100000000, status: 'Partial' },
      { id: 'inv-2', invoice_number: 'BILL-2026-0001', invoice_type: 'AP', partner_name: 'PT Sinar Logam Abadi', invoice_date: today(), due_date: today(), total_amount: 20535000, paid_amount: 0, status: 'Unpaid' }
    ],
    payments: [{ id: 'pay-1', payment_number: 'PAY-2026-0001', payment_type: 'IN', partner_name: 'PT Baja Nusantara', payment_date: today(), amount: 100000000, method: 'Transfer Bank' }],
    journals: [
      { id: 'jrn-1', journal_number: 'JRN-2026-0001', journal_date: today(), description: 'Pengakuan Pendapatan Termin 1', total_debit: 165000000, total_credit: 165000000, status: 'Posted' },
      { id: 'jrn-2', journal_number: 'JRN-2026-0002', journal_date: today(), description: 'Pembelian Plat Baja Mild Steel', total_debit: 18500000, total_credit: 18500000, status: 'Posted' }
    ],
    fixed_assets: [{ id: 'fa-1', asset_code: 'FA-001', name: 'Overhead Crane 5 Ton', purchase_date: '2024-05-01', acquisition_cost: 120000000, book_value: 96000000, status: 'Active' }],
    reconciliations: [],
    tax_transactions: [{ id: 'tx-1', tax_date: today(), tax_code: 'PPN-11', doc_no: 'INV-2026-0001', dpp_amount: 148648649, tax_amount: 16351351, direction: 'Output' }],
    report_templates: [{ id: 'rt-1', name: 'Ringkasan Material & Stok', module: 'inventory', description: 'Daftar stok material di seluruh gudang' }],
    notifications: [{ id: 'ntf-1', title: 'Mode Demo Aktif', message: 'Seluruh data disimpan di browser (localStorage). Anda bebas mencoba semua menu.', is_read: 0, created_at: today() }],
    audit_logs: [{ id: 'aud-1', created_at: nowIso(), username: 'admin', action: 'INIT', entity_type: 'demo', entity_id: 'local', new_values: { mode: 'localStorage' } }],
    messages: [],
    activities: []
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const fresh = buildInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {}
}

export function resetDemoStore() {
  const fresh = buildInitialStore();
  saveStore(fresh);
  return fresh;
}

function makeUserPayload(store, user) {
  const role = store.roles.find((r) => r.id === user.role_id) || store.roles[0];
  const permIds = new Set(store.role_permissions[role.id] || []);
  const permissions = store.permissions
    .filter((p) => permIds.has(p.id))
    .map((p) => ({ module: p.module, action: p.action, scope: 'all' }));
  return {
    id: user.id,
    companyId: store.company.id,
    username: user.username,
    email: user.email,
    fullName: user.full_name,
    roleId: role.id,
    roleCode: role.code,
    roleName: role.name,
    themePreference: user.theme_preference || 'light',
    permissions
  };
}

function currentUserFromToken(store, token) {
  if (!token) return null;
  const parts = String(token).split(':');
  const userId = parts[1];
  return store.users.find((u) => u.id === userId && u.is_active) || store.users[0];
}

function ok(data, extra = {}) {
  return { success: true, data, ...extra };
}

function logAudit(store, user, action, entityType, entityId, newValues = {}) {
  store.audit_logs.unshift({
    id: uid('aud'),
    created_at: nowIso(),
    username: user ? user.username : 'demo',
    action,
    entity_type: entityType,
    entity_id: entityId || '',
    new_values: newValues
  });
  if (store.audit_logs.length > 200) store.audit_logs.length = 200;
}

export function buildDemoBackupBlob(mode, groupIds) {
  const store = loadStore();
  const snapshot = {
    format: 'karyaone-erp-backup',
    version: 1,
    mode: mode || 'full',
    groups: groupIds && groupIds.length ? groupIds : ['core', 'master_data', 'procurement', 'crm_sales', 'inventory_workshop', 'projects_logistics', 'finance_tax', 'config_logs'],
    dialect: 'localStorage-demo',
    exportedAt: nowIso(),
    tables: {
      companies: [store.company],
      roles: store.roles,
      users: store.users,
      products: store.master.products,
      customers: store.master.customers,
      vendors: store.master.vendors,
      projects: store.master.projects,
      warehouses: store.master.warehouses,
      purchase_requisitions: store.prs,
      purchase_orders: store.pos,
      sales_orders: store.sales_orders,
      invoices: store.invoices
    }
  };
  return new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
}

export function buildDemoCsvBlob(entity) {
  const store = loadStore();
  const rows = store.master[entity] || [];
  if (!rows.length) return new Blob([''], { type: 'text/csv;charset=utf-8' });
  const cols = Object.keys(rows[0]);
  const lines = [cols.join(',')].concat(rows.map((r) => cols.map((c) => JSON.stringify(r[c] ?? '')).join(',')));
  return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
}

export async function handleDemoRequest(fullPath, { method = 'GET', body = null } = {}, token = '') {
  const store = loadStore();
  const [rawPath, queryStr] = fullPath.split('?');
  const path = rawPath.replace(/\/+$/, '');
  const query = new URLSearchParams(queryStr || '');
  const m = method.toUpperCase();
  const me = currentUserFromToken(store, token);

  // AUTH
  if (path === '/api/v1/auth/login' && m === 'POST') {
    const uname = String((body && body.username) || '').trim().toLowerCase();
    const user = store.users.find((u) => (u.username.toLowerCase() === uname || u.email.toLowerCase() === uname) && u.is_active)
      || store.users[0];
    const tok = `demo-token:${user.id}:${Date.now()}`;
    logAudit(store, user, 'LOGIN', 'users', user.id, { demo: true });
    saveStore(store);
    return ok({ token: tok, user: makeUserPayload(store, user) });
  }
  if (path === '/api/v1/auth/logout') return ok({ message: 'Logout berhasil' });
  if (path === '/api/v1/auth/me') {
    if (!me) {
      const err = new Error('Sesi tidak valid'); err.status = 401; throw err;
    }
    return ok(makeUserPayload(store, me));
  }
  if (path === '/api/v1/auth/theme' && m === 'PATCH') {
    if (me) { me.theme_preference = body.theme || 'light'; saveStore(store); }
    return ok({ themePreference: (body && body.theme) || 'light' });
  }
  if (path === '/api/v1/auth/change-password') return ok({ message: 'Password berhasil diperbarui (mode demo)' });
  if (path === '/api/v1/auth/forgot-password') return ok({ resetCode: '123456', message: 'Kode reset demo dibuat' });
  if (path === '/api/v1/auth/reset-password') return ok({ message: 'Password berhasil direset (mode demo)' });

  // DATABASES (Admin Demo)
  if (path === '/api/v1/databases' && m === 'GET') {
    return ok({ driver: 'localStorage', defaultDatabase: 'karyaone_demo', databases: ['karyaone_demo'] });
  }
  if (path === '/api/v1/databases' && m === 'POST') {
    return ok({ name: (body && body.name) || 'karyaone_demo', environment: 'demo' });
  }

  // COMPANY & ERP CONFIG
  if (path === '/api/v1/company/settings' && m === 'GET') return ok(store.company);
  if (path === '/api/v1/company/settings' && m === 'PUT') {
    Object.assign(store.company, body || {});
    saveStore(store);
    return ok(store.company);
  }
  if (path === '/api/v1/company/erp-config' && m === 'GET') return ok(store.erpConfig, { meta: DEMO_ERP_META });
  if (path === '/api/v1/company/erp-config' && m === 'PUT') {
    store.erpConfig = { ...store.erpConfig, ...(body || {}) };
    saveStore(store);
    return ok(store.erpConfig, { meta: DEMO_ERP_META });
  }
  if (path === '/api/v1/company/sequences' && m === 'GET') return ok(store.sequences);
  if (path.startsWith('/api/v1/company/sequences/') && m === 'PUT') {
    const id = path.split('/').pop();
    const row = store.sequences.find((s) => s.id === id);
    if (row) Object.assign(row, body || {});
    saveStore(store);
    return ok(row);
  }

  // NOTIFICATIONS & AUDIT
  if (path === '/api/v1/notifications' && m === 'GET') return ok(store.notifications);
  if (path === '/api/v1/notifications/read-all') {
    store.notifications.forEach((n) => { n.is_read = 1; });
    saveStore(store);
    return ok({ updated: true });
  }
  if (path.startsWith('/api/v1/notifications/') && path.endsWith('/read')) {
    const id = path.split('/')[4];
    const n = store.notifications.find((x) => x.id === id);
    if (n) n.is_read = 1;
    saveStore(store);
    return ok(n);
  }
  if (path === '/api/v1/audit-logs') return ok(store.audit_logs);

  // USERS & ROLES
  if (path === '/api/v1/users' && m === 'GET') {
    const data = store.users.map((u) => {
      const r = store.roles.find((x) => x.id === u.role_id);
      return { ...u, role_name: r ? r.name : '-' };
    });
    return ok(data);
  }
  if (path === '/api/v1/users' && m === 'POST') {
    const nu = { id: uid('usr'), is_active: 1, theme_preference: 'light', ...(body || {}) };
    store.users.push(nu);
    logAudit(store, me, 'CREATE', 'users', nu.id, { username: nu.username });
    saveStore(store);
    return ok(nu);
  }
  if (path.match(/^\/api\/v1\/users\/[^/]+\/reset-password$/) && m === 'POST') {
    return ok({ message: 'Password user berhasil direset (mode demo)' });
  }
  if (path.startsWith('/api/v1/users/')) {
    const id = decodeURIComponent(path.split('/').pop());
    const idx = store.users.findIndex((u) => u.id === id);
    if (m === 'PUT' && idx >= 0) {
      store.users[idx] = { ...store.users[idx], ...(body || {}), is_active: body.is_active ? 1 : 0 };
      saveStore(store);
      return ok(store.users[idx]);
    }
    if (m === 'DELETE' && idx >= 0) {
      store.users.splice(idx, 1);
      saveStore(store);
      return ok({ deleted: true });
    }
  }
  if (path === '/api/v1/roles' && m === 'GET') return ok(store.roles);
  if (path === '/api/v1/roles' && m === 'POST') {
    const nr = { id: uid('role'), is_system: 0, is_active: 1, ...(body || {}) };
    store.roles.push(nr);
    store.role_permissions[nr.id] = [];
    saveStore(store);
    return ok(nr);
  }
  if (path === '/api/v1/roles/permissions') return ok(store.permissions);
  if (path.match(/^\/api\/v1\/roles\/[^/]+\/permissions$/)) {
    const rid = decodeURIComponent(path.split('/')[4]);
    if (m === 'GET') {
      const pids = new Set(store.role_permissions[rid] || []);
      const rows = store.permissions.filter((p) => pids.has(p.id)).map((p) => ({ permission_id: p.id, scope: 'all', module: p.module, action: p.action }));
      return ok(rows);
    }
    if (m === 'PUT') {
      store.role_permissions[rid] = Array.isArray(body && body.permissionIds) ? body.permissionIds : [];
      saveStore(store);
      return ok({ message: 'Hak akses role diperbarui' });
    }
  }

  // MASTER DATA
  if (path === '/api/v1/master-data/registry') {
    const list = Object.entries(DEMO_REGISTRY).map(([key, cfg]) => ({
      entity: key,
      label: cfg.label,
      fields: cfg.fields || []
    }));
    return ok(list);
  }
  const mdMatch = path.match(/^\/api\/v1\/master-data\/([^/]+)(?:\/([^/]+))?$/);
  if (mdMatch) {
    const entity = mdMatch[1];
    const id = mdMatch[2] ? decodeURIComponent(mdMatch[2]) : null;
    if (!store.master[entity]) store.master[entity] = [];
    const list = store.master[entity];
    if (m === 'GET' && !id) return ok(list);
    if (m === 'GET' && id) return ok(list.find((r) => r.id === id) || null);
    if (m === 'POST') {
      const row = { id: uid(entity.slice(0, 3)), ...(body || {}) };
      if (!row.code && DEMO_REGISTRY[entity] && DEMO_REGISTRY[entity].autoCodePrefix) {
        row.code = `${DEMO_REGISTRY[entity].autoCodePrefix}-${String(list.length + 1).padStart(3, '0')}`;
      }
      list.unshift(row);
      logAudit(store, me, 'CREATE', entity, row.id, row);
      saveStore(store);
      return ok(row);
    }
    if (m === 'PUT' && id) {
      const idx = list.findIndex((r) => r.id === id);
      if (idx >= 0) list[idx] = { ...list[idx], ...(body || {}) };
      saveStore(store);
      return ok(list[idx]);
    }
    if (m === 'DELETE' && id) {
      const idx = list.findIndex((r) => r.id === id);
      if (idx >= 0) list.splice(idx, 1);
      saveStore(store);
      return ok({ deleted: true });
    }
  }

  // DASHBOARD
  if (path === '/api/v1/dashboard/summary') {
    return ok({
      counts: {
        products: store.master.products.length,
        customers: store.master.customers.length,
        vendors: store.master.vendors.length,
        projects: store.master.projects.length,
        purchase_orders: store.pos.length,
        sales_orders: store.sales_orders.length,
        employees: store.master.employees.length,
        tools: store.master.tools.length,
        vehicles: store.master.vehicles.length
      },
      lowStock: store.stock_balance.filter((s) => s.qty_on_hand <= 10),
      pendingApprovals: store.prs.filter((p) => p.status === 'Submitted').length,
      recentAudits: store.audit_logs.slice(0, 8)
    });
  }

  // PROCUREMENT
  if (path === '/api/v1/procurement/catalog') {
    const prod = (store.master.products || []).map((p) => ({ item_type: 'product', item_id: p.id, code: p.code, name: p.name, unit_price: p.standard_price || 0, uom: 'Unit' }));
    const cons = (store.master.consumables || []).map((c) => ({ item_type: 'consumable', item_id: c.id, code: c.code, name: c.name, unit_price: c.standard_price || 0, uom: 'Unit' }));
    return ok(prod.concat(cons));
  }
  if (path === '/api/v1/procurement/prs' && m === 'GET') return ok(store.prs);
  if (path === '/api/v1/procurement/prs' && m === 'POST') {
    const pr = { id: uid('pr'), pr_number: `PR-2026-${String(store.prs.length + 1).padStart(4, '0')}`, request_date: today(), status: 'Submitted', ...(body || {}) };
    store.prs.unshift(pr); saveStore(store); return ok(pr);
  }
  if (path.match(/^\/api\/v1\/procurement\/prs\/[^/]+\/approve$/)) {
    const id = decodeURIComponent(path.split('/')[5]);
    const pr = store.prs.find((x) => x.id === id); if (pr) pr.status = 'Approved'; saveStore(store); return ok(pr);
  }
  if (path === '/api/v1/procurement/pos' && m === 'GET') return ok(store.pos);
  if (path === '/api/v1/procurement/pos' && m === 'POST') {
    const po = { id: uid('po'), po_number: `PO-2026-${String(store.pos.length + 1).padStart(4, '0')}`, order_date: today(), status: 'Draft', ...(body || {}) };
    store.pos.unshift(po); saveStore(store); return ok(po);
  }
  if (path.match(/^\/api\/v1\/procurement\/pos\/[^/]+\/approve$/)) {
    const id = decodeURIComponent(path.split('/')[5]);
    const po = store.pos.find((x) => x.id === id); if (po) po.status = 'Approved'; saveStore(store); return ok(po);
  }
  if (path === '/api/v1/procurement/rfqs') return m === 'GET' ? ok(store.rfqs) : ok((store.rfqs.unshift({ id: uid('rfq'), ...(body || {}) }), store.rfqs[0]));
  if (path === '/api/v1/procurement/grns') return ok(store.grns);
  if (path === '/api/v1/procurement/returns') return m === 'GET' ? ok(store.returns) : ok((store.returns.unshift({ id: uid('ret'), ...(body || {}) }), store.returns[0]));
  if (path === '/api/v1/procurement/vendor-prices') return ok([]);

  // CRM & SALES
  if (path === '/api/v1/crm/leads') return m === 'GET' ? ok(store.crm_leads) : ok((store.crm_leads.unshift({ id: uid('ld'), ...(body || {}) }), store.crm_leads[0]));
  if (path === '/api/v1/crm/opportunities') return m === 'GET' ? ok(store.crm_opportunities) : ok((store.crm_opportunities.unshift({ id: uid('opp'), ...(body || {}) }), store.crm_opportunities[0]));
  if (path === '/api/v1/sales/quotations') return m === 'GET' ? ok(store.sales_quotations) : ok((store.sales_quotations.unshift({ id: uid('sq'), ...(body || {}) }), store.sales_quotations[0]));
  if (path === '/api/v1/sales/orders') return m === 'GET' ? ok(store.sales_orders) : ok((store.sales_orders.unshift({ id: uid('so'), ...(body || {}) }), store.sales_orders[0]));
  if (path === '/api/v1/sales/returns') return ok([]);

  // INVENTORY & OPERATIONS
  if (path === '/api/v1/inventory/balance') return ok(store.stock_balance);
  if (path === '/api/v1/inventory/alerts') return ok(store.stock_balance.filter((s) => s.qty_on_hand <= 10));
  if (path === '/api/v1/inventory/ledger') return ok(store.stock_ledger);
  if (path === '/api/v1/inventory/transactions' && m === 'POST') {
    const t = { id: uid('sl'), txn_date: today(), ...(body || {}) };
    store.stock_ledger.unshift(t); saveStore(store); return ok(t);
  }
  if (path === '/api/v1/operations/scraps') {
    if (m === 'GET') return ok(store.scraps);
    const sc = { id: uid('scr'), scrap_number: `SCR-2026-${String(store.scraps.length + 1).padStart(4, '0')}`, scrap_date: today(), ...(body || {}) };
    store.scraps.unshift(sc); saveStore(store); return ok(sc);
  }
  if (path === '/api/v1/operations/borrowings') return m === 'GET' ? ok(store.borrowings) : ok((store.borrowings.unshift({ id: uid('brw'), status: 'Requested', ...(body || {}) }), store.borrowings[0]));
  if (path === '/api/v1/operations/tools-tracking') return ok(store.master.tools);
  if (path === '/api/v1/operations/opname-history' || path === '/api/v1/operations/opname') return m === 'GET' ? ok(store.opnames) : ok((store.opnames.unshift({ id: uid('opn'), ...(body || {}) }), store.opnames[0]));
  if (path === '/api/v1/operations/opname-items') return ok([]);
  if (path === '/api/v1/operations/work-orders') return m === 'GET' ? ok(store.work_orders) : ok((store.work_orders.unshift({ id: uid('wo'), ...(body || {}) }), store.work_orders[0]));
  if (path === '/api/v1/operations/material-issues') return m === 'GET' ? ok(store.material_issues) : ok((store.material_issues.unshift({ id: uid('mi'), ...(body || {}) }), store.material_issues[0]));

  // LOGISTICS & PROJECTS
  if (path === '/api/v1/logistics/surat-jalan') return m === 'GET' ? ok(store.surat_jalan) : ok((store.surat_jalan.unshift({ id: uid('sj'), ...(body || {}) }), store.surat_jalan[0]));
  if (path === '/api/v1/logistics/berita-acara') return m === 'GET' ? ok(store.berita_acara) : ok((store.berita_acara.unshift({ id: uid('ba'), ...(body || {}) }), store.berita_acara[0]));
  if (path === '/api/v1/logistics/fleet-logs') return m === 'GET' ? ok(store.fleet_logs) : ok((store.fleet_logs.unshift({ id: uid('fl'), ...(body || {}) }), store.fleet_logs[0]));
  if (path === '/api/v1/logistics/project-allocations') return ok(store.project_allocations);
  if (path === '/api/v1/logistics/project-returns') return ok([]);
  if (path.match(/^\/api\/v1\/projects\/[^/]+\/summary$/)) {
    const pid = path.split('/')[4];
    const p = store.master.projects.find((x) => x.id === pid) || store.master.projects[0];
    return ok({ project: p, budget: p?.budget_amount || 0, expensesTotal: 0, milestones: [], expenses: [] });
  }
  if (path.match(/^\/api\/v1\/projects\/[^/]+\/(expenses|milestones)$/)) return m === 'GET' ? ok([]) : ok({ id: uid('pj'), ...(body || {}) });

  // FINANCE & TAX
  if (path === '/api/v1/finance/invoices') return m === 'GET' ? ok(store.invoices) : ok((store.invoices.unshift({ id: uid('inv'), ...(body || {}) }), store.invoices[0]));
  if (path === '/api/v1/finance/payments') return m === 'GET' ? ok(store.payments) : ok((store.payments.unshift({ id: uid('pay'), ...(body || {}) }), store.payments[0]));
  if (path === '/api/v1/finance/journals') return m === 'GET' ? ok(store.journals) : ok((store.journals.unshift({ id: uid('jrn'), ...(body || {}) }), store.journals[0]));
  if (path === '/api/v1/finance/fixed-assets') return m === 'GET' ? ok(store.fixed_assets) : ok((store.fixed_assets.unshift({ id: uid('fa'), ...(body || {}) }), store.fixed_assets[0]));
  if (path === '/api/v1/finance/reconciliations') return ok(store.reconciliations);
  if (path === '/api/v1/finance/tax-register') return ok(store.tax_transactions);
  if (path === '/api/v1/finance/statements') {
    return ok({
      pnl: { revenue: 165000000, expense: 18500000, netIncome: 146500000 },
      balanceSheet: { assets: 285000000, liabilities: 20535000, equity: 264465000 },
      trialBalance: store.master.accounts.map((a) => ({ code: a.code, name: a.name, debit: a.normal_balance === 'debit' ? 50000000 : 0, credit: a.normal_balance === 'credit' ? 50000000 : 0 }))
    });
  }

  // DYNAMIC / REPORTS
  if (path === '/api/v1/dynamic/db-schema') {
    const schemaSource = {
      purchase_orders: store.pos,
      purchase_requisitions: store.prs,
      sales_orders: store.sales_orders,
      invoices: store.invoices,
      stock_balance: store.stock_balance,
      ...store.master
    };
    const schemaList = Object.entries(schemaSource).map(([tname, rows]) => {
      const sample = (Array.isArray(rows) && rows[0]) || {};
      const cols = Object.keys(sample).filter((k) => k !== 'items').map((col) => ({
        name: col,
        type: typeof sample[col] === 'number' ? 'numeric' : 'text'
      }));
      return {
        table_name: tname,
        label: tname.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        row_count: Array.isArray(rows) ? rows.length : 0,
        columns: cols.length ? cols : [{ name: 'id', type: 'text' }, { name: 'name', type: 'text' }]
      };
    });
    return ok(schemaList);
  }
  if (path === '/api/v1/dynamic/report-templates') return m === 'GET' ? ok(store.report_templates) : ok((store.report_templates.unshift({ id: uid('rt'), ...(body || {}) }), store.report_templates[0]));
  if (path.startsWith('/api/v1/dynamic/report-templates/')) return ok({ id: path.split('/').pop(), ...(body || {}) });
  if (path === '/api/v1/dynamic/forms' || path.startsWith('/api/v1/dynamic/forms/')) return ok([]);
  if (path === '/api/v1/dynamic/designer-query') {
    const tname = (body && body.table_name) || 'purchase_orders';
    const lookup = {
      purchase_orders: store.pos,
      purchase_requisitions: store.prs,
      sales_orders: store.sales_orders,
      invoices: store.invoices,
      stock_balance: store.stock_balance,
      ...store.master
    };
    return ok({ rows: (lookup[tname] || []).slice(0, (body && body.limit) || 50) });
  }
  if (path.startsWith('/api/v1/dynamic/reports/')) {
    const rname = decodeURIComponent(path.split('/').pop());
    if (/procurement|po/i.test(rname)) return ok(store.pos);
    if (/sales|so/i.test(rname)) return ok(store.sales_orders);
    if (/inventory|stock/i.test(rname)) return ok(store.stock_balance);
    if (/finance|invoice/i.test(rname)) return ok(store.invoices);
    if (/project/i.test(rname)) return ok(store.master.projects);
    return ok(store.pos);
  }

  // BACKUP & RESTORE
  if (path === '/api/v1/system/backup/groups') {
    return ok({
      dialect: 'localStorage (Demo Browser)',
      totalTables: Object.keys(store.master).length + 10,
      groups: [
        { id: 'core', label: 'Sistem, Pengguna & RBAC', description: 'Perusahaan, role, hak akses, user', tableCount: 5, tables: ['companies', 'roles', 'users'] },
        { id: 'master_data', label: 'Master Data', description: 'Material, customer, vendor, proyek, gudang', tableCount: 13, tables: ['products', 'customers', 'vendors', 'projects', 'warehouses'] },
        { id: 'procurement', label: 'Pembelian / Procurement', description: 'PR, PO, RFQ, Return', tableCount: 4, tables: ['purchase_requisitions', 'purchase_orders'] },
        { id: 'finance_tax', label: 'Keuangan & Pajak', description: 'Invoice, pembayaran, jurnal, pajak', tableCount: 4, tables: ['invoices'] }
      ]
    });
  }
  if (path === '/api/v1/system/restore' && m === 'POST') {
    const snap = body && body.snapshot;
    if (snap && snap.tables) {
      if (Array.isArray(snap.tables.products)) store.master.products = snap.tables.products;
      if (Array.isArray(snap.tables.customers)) store.master.customers = snap.tables.customers;
      if (Array.isArray(snap.tables.vendors)) store.master.vendors = snap.tables.vendors;
      saveStore(store);
    }
    return ok({ strategy: (body && body.strategy) || 'merge', restoredTables: [{ table: 'products' }], inserted: 1, skipped: 0, errors: [] }, { message: 'Restore demo selesai (localStorage).' });
  }

  // Fallback for other GET/POST/PUT/DELETE in demo mode
  if (m === 'GET') return ok([]);
  return ok({ id: uid('demo'), ...(body || {}), message: 'Aksi disimulasikan di mode demo (localStorage)' });
}
