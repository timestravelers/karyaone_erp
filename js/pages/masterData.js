import { apiRequest, getToken, buildDemoCsvBlob } from '../api.js';
import { escapeHtml } from '../utils.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';

const QUICK_TABS = [
  ['products', 'Material'],
  ['customers', 'Customer'],
  ['vendors', 'Vendor'],
  ['projects', 'Proyek'],
  ['warehouses', 'Gudang'],
  ['tools', 'Tools'],
  ['consumables', 'Consumables'],
  ['vehicles', 'Kendaraan'],
  ['drivers', 'Driver'],
  ['accounts', 'Akun COA'],
  ['taxes', 'Pajak'],
  ['uoms', 'Satuan / UOM'],
  ['product_categories', 'Kategori Material']
];

function canManageSettings(user) {
  if (!user) return false;
  if (user.roleCode === 'super_admin') return true;
  const perms = user.permissions || [];
  return Array.isArray(perms) && perms.some((p) => {
    if (!p) return false;
    if (typeof p === 'string') return p === 'company:manage_settings' || p === '*:*';
    return p.module === 'company' && p.action === 'manage_settings';
  });
}

export async function renderMasterDataPage(container, {
  initialEntity = 'products',
  user = null,
  erpConfig = null,
  onErpConfigUpdated = null,
  onOpenSettingsTab = null
} = {}) {
  const [regRes, cfgRes] = await Promise.all([
    apiRequest('/api/v1/master-data/registry'),
    erpConfig ? Promise.resolve({ data: erpConfig }) : apiRequest('/api/v1/company/erp-config').catch(() => ({ data: null }))
  ]);
  const registry = regRes.data;
  let activeConfig = cfgRes.data || erpConfig || { show_material_price: false, master_tabs: {} };
  const isAdmin = canManageSettings(user);

  const visibleTabs = QUICK_TABS.filter(([ent]) => {
    if (!activeConfig || !activeConfig.master_tabs) return true;
    return activeConfig.master_tabs[ent] !== false;
  });
  const allowedTabIds = new Set(visibleTabs.map(([id]) => id));
  const fallbackEntity = visibleTabs.length ? visibleTabs[0][0] : 'products';
  let currentEntity = registry.some((r) => r.entity === initialEntity) && (!Object.keys(activeConfig.master_tabs || {}).length || activeConfig.master_tabs[initialEntity] !== false)
    ? initialEntity
    : fallbackEntity;

  async function loadAndRender() {
    const meta = registry.find((r) => r.entity === currentEntity) || registry[0];
    const listRes = await apiRequest(`/api/v1/master-data/${currentEntity}`);
    const rows = listRes.data;
    const showMaterialPrice = Boolean(activeConfig && activeConfig.show_material_price);

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          ${visibleTabs.map(([ent, lbl]) => `
            <button class="tab-pill ${currentEntity === ent ? 'active' : ''}" data-ent="${ent}">${lbl}</button>
          `).join('')}
          <select id="md-other-select" class="tab-pill" style="cursor:pointer;">
            <option value="">Master Lainnya...</option>
            ${registry
              .filter((r) => !activeConfig.master_tabs || activeConfig.master_tabs[r.entity] !== false || !allowedTabIds.has(r.entity))
              .map((r) => `<option value="${r.entity}" ${r.entity === currentEntity ? 'selected' : ''}>${r.label}</option>`)
              .join('')}
          </select>
        </div>
        <div id="md-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('.tab-pill[data-ent]').forEach((b) => {
      b.onclick = () => { currentEntity = b.dataset.ent; loadAndRender(); };
    });
    container.querySelector('#md-other-select').onchange = (e) => {
      if (e.target.value) { currentEntity = e.target.value; loadAndRender(); }
    };

    const allFields = (currentEntity === 'products' && !showMaterialPrice)
      ? meta.fields.filter((f) => f.name !== 'standard_price')
      : meta.fields;
    const visibleFields = allFields.slice(0, 6);

    const relEntities = [...new Set(allFields.filter((f) => f.type === 'relation' && f.relationEntity).map((f) => f.relationEntity))];
    const relCache = {};
    await Promise.all(relEntities.map(async (ent) => {
      try {
        const r = await apiRequest(`/api/v1/master-data/${ent}`);
        relCache[ent] = r.data || [];
      } catch (_) {
        relCache[ent] = [];
      }
    }));

    const toCol = (f) => {
      if (f.type === 'relation' && f.relationEntity) {
        const lblKey = f.relationLabel || 'name';
        const opts = (relCache[f.relationEntity] || []).map((item) => ({
          value: String(item.id),
          label: String(item[lblKey] || item.name || item.code || item.id),
          sub: item.code && item[lblKey] !== item.code ? String(item.code) : ''
        }));
        const lblMap = new Map(opts.map((o) => [o.value, o.label]));
        return {
          key: f.name,
          label: f.label,
          type: 'autocomplete',
          options: opts,
          defaultValue: f.defaultValue,
          autoNumber: Boolean(f.autoNumber),
          render: (v) => {
            if (v === null || v === undefined || v === '') return '-';
            return escapeHtml(lblMap.get(String(v)) || String(v));
          }
        };
      }
      return {
        key: f.name,
        label: f.label,
        type: f.type,
        options: f.options,
        defaultValue: f.defaultValue,
        autoNumber: Boolean(f.autoNumber)
      };
    };
    const allCols = allFields.map(toCol);
    const cols = visibleFields.map(toCol);

    const extraButtons = [
      {
        label: 'Export CSV',
        onClick: () => {
          Promise.resolve(buildDemoCsvBlob(currentEntity)).then((blob) => {
            const u = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = u; a.download = `${currentEntity}.csv`; a.click();
          });
        }
      }
    ];

    if (isAdmin && currentEntity === 'products') {
      extraButtons.push({
        label: showMaterialPrice ? 'Sembunyikan Harga' : 'Tampilkan Harga',
        onClick: async () => {
          try {
            const nextVal = !showMaterialPrice;
            const res = await apiRequest('/api/v1/company/erp-config', {
              method: 'PUT',
              body: { show_material_price: nextVal }
            });
            activeConfig = res.data;
            if (onErpConfigUpdated) onErpConfigUpdated(activeConfig);
            showToast(nextVal ? 'Kolom harga Material ditampilkan' : 'Kolom harga Material disembunyikan', 'success');
            await loadAndRender();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    }

    if (isAdmin && onOpenSettingsTab) {
      extraButtons.push({
        label: '+ Atur Tipe / Unit',
        onClick: () => onOpenSettingsTab('options')
      });
    }

    renderInlineDataTable(container.querySelector('#md-dt-root'), {
      title: meta.label,
      columns: cols,
      formColumns: allCols,
      rows,
      searchPlaceholder: `Cari ${meta.label}...`,
      extraButtons,
      onCreateRow: async (payload) => {
        await apiRequest(`/api/v1/master-data/${currentEntity}`, { method: 'POST', body: payload });
        await loadAndRender();
      },
      onSaveRow: async (orig, payload) => {
        await apiRequest(`/api/v1/master-data/${currentEntity}/${orig.id}`, { method: 'PUT', body: payload });
        await loadAndRender();
      },
      onDeleteRow: async (orig) => {
        await apiRequest(`/api/v1/master-data/${currentEntity}/${orig.id}`, { method: 'DELETE' });
        await loadAndRender();
      }
    });
  }

  await loadAndRender();
}
