import { renderDevFooterHtml, bindDevFooter } from './integrity.js';
import { apiRequest, getToken, setToken } from './api.js';
import { applyTheme, setBackgroundTheme, toggleUserTheme } from './theme.js';
import { renderTopHeader } from './components/topbar.js';
import { renderSidebar } from './components/sidebar.js';
import { renderLoginPage } from './pages/login.js';
import { renderHomeLauncher } from './pages/homeLauncher.js';
import { renderDashboardPage } from './pages/dashboard.js';
import { renderMasterDataPage } from './pages/masterData.js';
import { renderUsersRolesPage } from './pages/usersRoles.js';
import { renderCompanySettingsPage } from './pages/companySettings.js';
import { renderAuditLogsPage } from './pages/auditLogs.js';
import { renderCrmPage } from './pages/crm.js';
import { renderProcurementPage, renderSalesPage } from './pages/procurementSales.js';
import { renderInventoryPage, renderToolsWorkshopPage } from './pages/inventoryToolsWorkshop.js';
import { renderDeliveryFleetPage, renderProjectMgmtPage } from './pages/deliveryFleetProject.js';
import { renderFinanceTaxPage } from './pages/financeTax.js';
import { renderReportsDesignerPage } from './pages/reportsBuilder.js';
import { showToast } from './components/toast.js';
import { escapeHtml, hasModuleAccess } from './utils.js';

const VALID_ROUTES = new Set([
  'home', 'dashboard', 'master-data', 'crm-sales', 'procurement',
  'operations', 'logistics', 'projects', 'finance', 'reports', 'administration', 'settings'
]);

const state = {
  user: null,
  company: null,
  erpConfig: null,
  erpConfigMeta: null,
  settingsInitialTab: 'profile',
  notifications: [],
  theme: 'light',
  bgTheme: 'slate',
  route: 'home',
  masterEntity: 'products',
  sidebarOpen: localStorage.getItem('erp_sidebar_open') === '1'
};

function readRouteFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_ROUTES.has(hash) ? hash : 'home';
}

function navigateTo(route, { updateHash = true } = {}) {
  state.route = VALID_ROUTES.has(route) ? route : 'home';
  if (updateHash) {
    const targetHash = `#/${state.route}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }
  renderShell();
}

window.addEventListener('hashchange', () => {
  if (!state.user) return;
  const r = readRouteFromHash();
  if (r !== state.route) {
    state.route = r;
    renderShell();
  }
});

window.addEventListener('erp:unauthorized', () => {
  state.user = null;
  showToast('Sesi Anda telah berakhir, silakan masuk kembali', 'error');
  init();
});

async function init() {
  const app = document.getElementById('app');
  if (!getToken()) {
    renderLoginPage(app, async (user) => {
      state.user = user;
      const applied = applyTheme(user.themePreference);
      state.theme = applied.theme;
      state.bgTheme = applied.bg;
      state.route = readRouteFromHash();
      await loadShellData();
      navigateTo(state.route);
    });
    return;
  }
  try {
    const me = await apiRequest('/api/v1/auth/me');
    state.user = me.data;
    const applied = applyTheme(state.user.themePreference);
    state.theme = applied.theme;
    state.bgTheme = applied.bg;
    state.route = readRouteFromHash();
    await loadShellData();
    renderShell();
  } catch (_) {
    setToken('');
    init();
  }
}

async function loadShellData() {
  const [compRes, notifRes, cfgRes] = await Promise.all([
    apiRequest('/api/v1/company/settings'),
    apiRequest('/api/v1/notifications'),
    apiRequest('/api/v1/company/erp-config').catch(() => ({ data: null, meta: null }))
  ]);
  state.company = compRes.data;
  state.notifications = notifRes.data;
  state.erpConfig = cfgRes.data;
  state.erpConfigMeta = cfgRes.meta;
}

function renderShell() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="erp-shell-nosidebar">
      <header id="header-root"></header>
      <div class="erp-shell-body">
        ${state.sidebarOpen ? '<aside id="sidebar-root"></aside>' : ''}
        <main class="page-workspace" id="page-root"></main>
      </div>
      ${renderDevFooterHtml()}
    </div>
  `;

  renderTopHeader(document.getElementById('header-root'), {
    user: state.user,
    theme: state.theme,
    bgTheme: state.bgTheme,
    notifications: state.notifications,
    activeRoute: state.route,
    erpConfig: state.erpConfig,
    sidebarOpen: state.sidebarOpen,
    onToggleSidebar: () => {
      state.sidebarOpen = !state.sidebarOpen;
      localStorage.setItem('erp_sidebar_open', state.sidebarOpen ? '1' : '0');
      renderShell();
    },
    onOpenHome: () => navigateTo('home'),
    onNavigate: (route) => navigateTo(route),
    onToggleTheme: async () => { state.theme = await toggleUserTheme(state.theme); renderShell(); },
    onChangeBg: (bgId) => { state.bgTheme = setBackgroundTheme(bgId); renderShell(); },
    onNotificationsUpdated: async () => {
      const notifRes = await apiRequest('/api/v1/notifications');
      state.notifications = notifRes.data;
      renderShell();
    },
    onLogout: async () => {
      try { await apiRequest('/api/v1/auth/logout', { method: 'POST' }); } catch (_) {}
      setToken('');
      state.user = null;
      window.location.hash = '';
      init();
    }
  });

  if (state.sidebarOpen) {
    const sb = document.getElementById('sidebar-root');
    if (sb) {
      const routeMap = { crm: 'crm-sales', sales: 'crm-sales', purchasing: 'procurement', inventory: 'operations', warehouse: 'master-data', workshop: 'operations', tools: 'operations', consumables: 'master-data', fleet: 'logistics', project: 'projects', delivery: 'logistics', accounting: 'finance', tax: 'finance' };
      renderSidebar(sb, {
        activeRoute: state.route,
        collapsed: false,
        company: state.company,
        erpConfig: state.erpConfig,
        user: state.user,
        onNavigate: (r) => {
          if (['contacts', 'warehouse', 'consumables'].includes(r)) state.masterEntity = r === 'warehouse' ? 'warehouses' : r;
          navigateTo(routeMap[r] || r);
        }
      });
    }
  }
  bindDevFooter(app);
  renderActivePage();
}

async function renderTabbedWrapper(pageRoot, tabs) {
  let active = tabs[0].id;
  async function draw() {
    pageRoot.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          ${tabs.map((t) => `<button class="tab-pill ${active === t.id ? 'active' : ''}" data-tid="${escapeHtml(t.id)}">${t.label}</button>`).join('')}
        </div>
        <div id="tab-content-root"></div>
      </div>
    `;
    pageRoot.querySelectorAll('.tab-pill').forEach((b) => {
      b.onclick = () => { active = b.dataset.tid; draw(); };
    });
    const current = tabs.find((t) => t.id === active);
    await current.render(pageRoot.querySelector('#tab-content-root'));
  }
  await draw();
}

async function renderActivePage() {
  const pageRoot = document.getElementById('page-root');
  try {
    if (state.route !== 'home' && !hasModuleAccess(state.user, state.route)) {
      pageRoot.innerHTML = `
        <div class="state-notice-card is-warning">
          <div class="state-notice-icon">&#128274;</div>
          <h3 style="margin:0 0 6px;font-size:17px;">Akses Dibatasi</h3>
          <p style="margin:0;font-size:13px;color:var(--text-secondary);line-height:1.55;">
            Role Anda saat ini (<strong>${escapeHtml(state.user?.roleName || '-')}</strong>) belum memiliki izin untuk membuka halaman ini. Hubungi Administrator jika membutuhkan akses tambahan.
          </p>
          <div style="margin-top:18px;display:flex;justify-content:center;gap:8px;">
            <button type="button" class="btn btn-primary" id="btn-back-home">Kembali ke Beranda</button>
          </div>
        </div>
      `;
      const backBtn = pageRoot.querySelector('#btn-back-home');
      if (backBtn) backBtn.onclick = () => navigateTo('home');
      return;
    }
    if (state.route === 'home') {
      renderHomeLauncher(pageRoot, {
        user: state.user,
        erpConfig: state.erpConfig,
        onLaunchApp: (app) => {
          if (app.entity) state.masterEntity = app.entity;
          navigateTo(app.route || app.id);
        }
      });
    } else if (state.route === 'settings') {
      await renderCompanySettingsPage(pageRoot, {
        theme: state.theme,
        bgTheme: state.bgTheme,
        user: state.user,
        initialTab: state.settingsInitialTab,
        onThemeChanged: (t) => { state.theme = t; renderShell(); },
        onBgChanged: (bg) => { state.bgTheme = bg; renderShell(); },
        onCompanyUpdated: (u) => { state.company = u; renderShell(); },
        onErpConfigUpdated: (cfg, meta) => { state.erpConfig = cfg; if (meta) state.erpConfigMeta = meta; renderShell(); },
        onOpenMasterEntity: (ent) => { state.masterEntity = ent; navigateTo('master-data'); }
      });
      state.settingsInitialTab = 'profile';
    } else if (state.route === 'master-data') {
      await renderMasterDataPage(pageRoot, {
        initialEntity: state.masterEntity,
        user: state.user,
        erpConfig: state.erpConfig,
        onErpConfigUpdated: (cfg) => { state.erpConfig = cfg; },
        onOpenSettingsTab: (tabId) => { state.settingsInitialTab = tabId; navigateTo('settings'); }
      });
    } else if (state.route === 'dashboard') {
      await renderDashboardPage(pageRoot, {
        onNavigateMaster: (entity) => { state.masterEntity = entity; navigateTo('master-data'); }
      });
    } else if (state.route === 'crm-sales') {
      await renderTabbedWrapper(pageRoot, [
        { id: 'crm', label: 'CRM Leads & Pipeline', render: renderCrmPage },
        { id: 'sales', label: 'Sales Order & Quotation', render: renderSalesPage }
      ]);
    } else if (state.route === 'procurement') {
      await renderProcurementPage(pageRoot, { erpConfig: state.erpConfig });
    } else if (state.route === 'operations') {
      await renderTabbedWrapper(pageRoot, [
        { id: 'inv', label: 'Inventory & Stock Ledger', render: renderInventoryPage },
        { id: 'tools', label: 'Tools, Consumables & Workshop', render: (el) => renderToolsWorkshopPage(el, 'tools') }
      ]);
    } else if (state.route === 'logistics') {
      await renderDeliveryFleetPage(pageRoot);
    } else if (state.route === 'projects') {
      await renderProjectMgmtPage(pageRoot);
    } else if (state.route === 'finance') {
      await renderFinanceTaxPage(pageRoot);
    } else if (state.route === 'reports') {
      await renderReportsDesignerPage(pageRoot);
    } else if (state.route === 'administration') {
      await renderTabbedWrapper(pageRoot, [
        { id: 'users', label: 'Users & 18 Roles RBAC', render: renderUsersRolesPage },
        { id: 'audit', label: 'Audit Trail', render: renderAuditLogsPage }
      ]);
    }
  } catch (err) {
    const rawMsg = String((err && err.message) || 'Terjadi kesalahan saat memuat halaman');
    const isForbidden = (err && err.status === 403) || /akses ditolak|hak akses/i.test(rawMsg);
    showToast(rawMsg, isForbidden ? 'warning' : 'error');
    const permMatch = rawMsg.match(/([a-z_]+:[a-z_]+)/i);
    pageRoot.innerHTML = `
      <div class="state-notice-card ${isForbidden ? 'is-warning' : 'is-error'}">
        <div class="state-notice-icon">${isForbidden ? '&#128274;' : '&#9888;'}</div>
        <h3 style="margin:0 0 6px;font-size:17px;">${isForbidden ? 'Akses Dibatasi' : 'Tidak Dapat Memuat Halaman'}</h3>
        <p style="margin:0;font-size:13px;color:var(--text-secondary);line-height:1.55;">
          ${isForbidden
            ? `Akun Anda (<strong>${escapeHtml(state.user?.roleName || '-')}</strong>) tidak memiliki izin untuk membuka data ini. Silakan hubungi Administrator.`
            : escapeHtml(rawMsg)}
        </p>
        ${isForbidden && permMatch ? `<div class="state-notice-code">Izin diperlukan: ${escapeHtml(permMatch[1])}</div>` : ''}
        <div style="margin-top:18px;display:flex;justify-content:center;gap:8px;">
          <button type="button" class="btn btn-primary" id="btn-err-home">Kembali ke Beranda</button>
        </div>
      </div>
    `;
    const homeBtn = pageRoot.querySelector('#btn-err-home');
    if (homeBtn) homeBtn.onclick = () => navigateTo('home');
  }
}

init();
