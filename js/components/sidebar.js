import { iconHtml, hasModuleAccess } from '../utils.js';

export const SIDEBAR_MENU = [
  { id: 'home', label: 'Beranda Apps', icon: 'grid' },
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'master-data', label: 'Material & Master', icon: 'products' },
  { id: 'crm-sales', label: 'CRM & Sales', icon: 'crm' },
  { id: 'procurement', label: 'Purchase / Procurement', icon: 'procurement' },
  { id: 'operations', label: 'Inventory & Tools', icon: 'tools' },
  { id: 'logistics', label: 'Delivery & Fleet', icon: 'logistics' },
  { id: 'projects', label: 'Project Management', icon: 'projects' },
  { id: 'finance', label: 'Finance & Tax', icon: 'finance' },
  { id: 'reports', label: 'Reports & Designer', icon: 'reports' },
  { id: 'administration', label: 'Users & RBAC', icon: 'administration' },
  { id: 'settings', label: 'Settings & Backup', icon: 'settings' }
];

export function renderSidebar(container, { activeRoute, collapsed, company, erpConfig, user, onNavigate }) {
  const visibleItems = SIDEBAR_MENU.filter((it) => {
    if (it.id === 'home') return true;
    const modOn = !erpConfig || !erpConfig.modules || erpConfig.modules[it.id] !== false;
    const roleOn = !user || hasModuleAccess(user, it.id);
    return modOn && roleOn;
  });
  const logoHtml = company?.logo_data
    ? `<img src="${company.logo_data}" alt="Logo" />`
    : `<div style="width:32px;height:32px;border-radius:6px;background:var(--accent);display:flex;align-items:center;justify-content:center;font-weight:700;">E</div>`;

  container.className = `sidebar ${collapsed ? 'collapsed' : ''}`;
  container.innerHTML = `
    <div class="sidebar-brand">
      ${logoHtml}
      <span class="brand-text">${company?.name || 'KaryaOne ERP'}</span>
    </div>
    <nav class="sidebar-nav">
      ${visibleItems.map((item) => `
        <div class="nav-item ${activeRoute === item.id ? 'active' : ''}" data-route="${item.id}" title="${item.label}">
          ${iconHtml(item.icon, 16)}
          <span class="nav-label">${item.label}</span>
        </div>
      `).join('')}
    </nav>
  `;

  container.querySelectorAll('.nav-item').forEach((el) => {
    el.addEventListener('click', () => onNavigate(el.dataset.route));
  });
}
