import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { escapeHtml, SVG_ICONS } from '../utils.js';

export async function renderDashboardPage(container, { onNavigateMaster }) {
  const res = await apiRequest('/api/v1/dashboard/summary');
  const { counts, recentProjects, recentLogs } = res.data;
  let activeTab = 'kpi';

  const cards = [
    ['products', SVG_ICONS.products, 'Produk / Barang', counts.products, '#4f46e5'],
    ['customers', SVG_ICONS.customers, 'Customers', counts.customers, '#0284c7'],
    ['vendors', SVG_ICONS.vendors, 'Vendors', counts.vendors, '#059669'],
    ['projects', SVG_ICONS.projects, 'Projects', counts.projects, '#d97706'],
    ['warehouses', SVG_ICONS.warehouses, 'Warehouses', counts.warehouses, '#0d9488'],
    ['tools', SVG_ICONS.tools, 'Tools & Equipment', counts.tools, '#7c3aed'],
    ['vehicles', SVG_ICONS.vehicles, 'Vehicles / Fleet', counts.vehicles, '#dc2626'],
    ['employees', SVG_ICONS.employees, 'Employees', counts.employees, '#475569']
  ];

  function render() {
    container.innerHTML = `
      <div class="kpi-grid">
        ${cards.map(([entity, svg, label, val, color]) => `
          <div class="kpi-card" style="cursor:pointer;" data-entity="${escapeHtml(entity)}">
            <div class="kpi-icon" style="background:${color}18;color:${color};">${svg}</div>
            <div>
              <div class="kpi-title">${escapeHtml(label)}</div>
              <div class="kpi-value">${Number(val || 0).toLocaleString('id-ID')}</div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'kpi' ? 'active' : ''}" data-tab="kpi">
            <span style="display:inline-flex;width:15px;height:15px;">${SVG_ICONS.projects}</span> Proyek Aktif
          </button>
          <button class="tab-pill ${activeTab === 'logs' ? 'active' : ''}" data-tab="logs">
            <span style="display:inline-flex;width:15px;height:15px;">${SVG_ICONS.audit}</span> Aktivitas Audit Terbaru
          </button>
        </div>
        <div id="dash-tab-body"></div>
      </div>
    `;

    container.querySelectorAll('[data-entity]').forEach((el) => {
      el.onclick = () => onNavigateMaster(el.dataset.entity);
    });
    container.querySelectorAll('.tab-pill').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.tab; render(); };
    });

    const body = container.querySelector('#dash-tab-body');
    if (activeTab === 'kpi') {
      renderInlineDataTable(body, {
        rows: recentProjects,
        columns: [
          { key: 'code', label: 'Kode' },
          { key: 'name', label: 'Nama Proyek' },
          { key: 'location', label: 'Lokasi' },
          { key: 'status', label: 'Status', render: (v) => `<span class="badge">${escapeHtml(v)}</span>` }
        ]
      });
    } else {
      renderInlineDataTable(body, {
        rows: recentLogs,
        columns: [
          { key: 'username', label: 'User' },
          { key: 'action', label: 'Aksi', render: (v) => `<span class="badge">${escapeHtml(v)}</span>` },
          { key: 'entity_type', label: 'Entitas' },
          { key: 'created_at', label: 'Waktu' }
        ]
      });
    }
  }

  render();
}
