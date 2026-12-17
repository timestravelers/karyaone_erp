import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';

export async function renderCrmPage(container) {
  let activeTab = 'leads';

  async function draw() {
    const [leadsRes, oppsRes] = await Promise.all([
      apiRequest('/api/v1/crm/leads'),
      apiRequest('/api/v1/crm/opportunities')
    ]);
    const leads = leadsRes.data || [];
    const opps = oppsRes.data || [];

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'leads' ? 'active' : ''}" data-ctab="leads">CRM Leads</button>
          <button class="tab-pill ${activeTab === 'opps' ? 'active' : ''}" data-ctab="opps">Sales Pipeline (Opportunities)</button>
        </div>
        <div id="crm-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-ctab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.ctab; draw(); };
    });

    const dtRoot = container.querySelector('#crm-dt-root');
    if (activeTab === 'leads') {
      renderInlineDataTable(dtRoot, {
        title: 'CRM Leads',
        model: 'crm_leads',
        columns: [
          { key: 'lead_name', label: 'Nama Lead' },
          { key: 'company_name', label: 'Perusahaan' },
          { key: 'email', label: 'Email' },
          { key: 'phone', label: 'Telepon' },
          { key: 'source', label: 'Sumber' },
          { key: 'status', label: 'Status', type: 'select', options: ['New', 'Qualified', 'Converted', 'Lost'], render: (v) => `<span class="badge badge-info">${v || 'New'}</span>` }
        ],
        rows: leads,
        searchPlaceholder: 'Cari Lead...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/crm/leads', { method: 'POST', body: payload });
          await draw();
        },
        customActions: [
          {
            label: 'Convert',
            onClick: async (row) => {
              await apiRequest(`/api/v1/crm/leads/${row.id}/convert`, { method: 'POST', body: {} });
              showToast('Lead dikonversi menjadi Customer & Opportunity', 'success');
              activeTab = 'opps';
              await draw();
            }
          }
        ]
      });
    } else {
      renderInlineDataTable(dtRoot, {
        title: 'Sales Pipeline (Opportunities)',
        model: 'crm_opportunities',
        columns: [
          { key: 'title', label: 'Opportunity' },
          { key: 'customer_name', label: 'Customer', editable: false },
          { key: 'stage', label: 'Stage', type: 'select', options: ['Qualification', 'Proposition', 'Negotiation', 'Won', 'Lost'], render: (v) => `<span class="badge badge-success">${v || 'Qualification'}</span>` },
          { key: 'expected_revenue', label: 'Nilai Proyeksi', type: 'number', render: (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}` },
          { key: 'probability', label: 'Prob (%)', type: 'number' }
        ],
        rows: opps,
        searchPlaceholder: 'Cari Opportunity...',
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/crm/opportunities', { method: 'POST', body: payload });
          await draw();
        }
      });
    }
  }

  await draw();
}
