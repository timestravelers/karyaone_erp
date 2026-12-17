import { BG_THEMES } from '../theme.js';
import { ODOO_APPS } from '../pages/homeLauncher.js';
import { escapeHtml, iconHtml, hasModuleAccess } from '../utils.js';
import { apiRequest } from '../api.js';
import { showToast } from './toast.js';

export function renderTopHeader(headerEl, {
  user, theme, bgTheme, notifications = [], activeRoute, erpConfig,
  onOpenHome, onNavigate, onToggleTheme, onChangeBg, onLogout, onNotificationsUpdated, onToggleSidebar, sidebarOpen
}) {
  const modEnabled = (id) => (!erpConfig || !erpConfig.modules || erpConfig.modules[id] !== false) && hasModuleAccess(user, id);
  const unread = notifications.filter((n) => !n.is_read).length;
  const currentApp = ODOO_APPS.find((a) => a.id === activeRoute) || { label: 'Home', iconKey: 'dashboard' };
  const initial = escapeHtml((user?.fullName || user?.username || 'U').charAt(0).toUpperCase());

  headerEl.className = 'topbar-header';
  headerEl.innerHTML = `
    <div class="odoo-left-nav">
      <button class="app-grid-btn" id="btn-sidebar-toggle" title="Toggle Sidebar Kiri" style="font-size:16px;">&#9776;</button>
      <button class="app-grid-btn" id="btn-app-launcher" title="App Launcher">${iconHtml('grid', 18)}</button>
      <div class="odoo-app-title">
        ${iconHtml(currentApp.iconKey || 'dashboard', 17)}
        <span>${escapeHtml(activeRoute === 'home' ? 'Dashboard Apps' : currentApp.label)}</span>
      </div>
      ${modEnabled('master-data') ? `<button class="odoo-menu-link ${activeRoute === 'master-data' ? 'active' : ''}" data-go="master-data">Material &amp; Master</button>` : ''}
      ${modEnabled('procurement') ? `<button class="odoo-menu-link ${activeRoute === 'procurement' ? 'active' : ''}" data-go="procurement">Purchase</button>` : ''}
      ${modEnabled('crm-sales') ? `<button class="odoo-menu-link ${activeRoute === 'crm-sales' ? 'active' : ''}" data-go="crm-sales">Sales</button>` : ''}
      ${modEnabled('operations') ? `<button class="odoo-menu-link ${activeRoute === 'operations' ? 'active' : ''}" data-go="operations">Inventory</button>` : ''}
      ${modEnabled('finance') ? `<button class="odoo-menu-link ${activeRoute === 'finance' ? 'active' : ''}" data-go="finance">Accounting</button>` : ''}
      ${modEnabled('reports') ? `<button class="odoo-menu-link ${activeRoute === 'reports' ? 'active' : ''}" data-go="reports">Reports</button>` : ''}
      ${modEnabled('settings') ? `<button class="odoo-menu-link ${activeRoute === 'settings' ? 'active' : ''}" data-go="settings">Settings</button>` : ''}
    </div>
    <div class="topbar-actions">
      <select id="quick-bg-select" class="btn btn-sm" title="Background Theme">
        ${BG_THEMES.map((b) => `<option value="${escapeHtml(b.id)}" ${bgTheme === b.id ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
      </select>
      <button class="btn btn-sm" id="btn-theme-toggle" title="Day / Night Mode">
        ${iconHtml(theme === 'dark' ? 'sun' : 'moon', 15)}
      </button>
      <div class="notif-wrap">
        <button class="btn btn-sm" id="btn-notif-bell" title="Notifications">
          ${iconHtml('bell', 15)} <span>${unread}</span>
        </button>
        <div class="notif-dropdown" id="notif-dropdown" style="display:none;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:13px;">Notifikasi (${unread} belum dibaca)</strong>
            ${unread > 0 ? '<button class="btn btn-sm" id="btn-notif-read-all">Tandai semua dibaca</button>' : ''}
          </div>
          ${notifications.length ? notifications.slice(0, 12).map((n) => `
            <div class="notif-item ${n.is_read ? '' : 'unread'}" data-nid="${escapeHtml(n.id)}">
              <div style="font-weight:600;font-size:12px;">${escapeHtml(n.title)}</div>
              <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(n.message)}</div>
              <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${escapeHtml(n.created_at || '')}</div>
            </div>
          `).join('') : '<div style="padding:12px;text-align:center;color:var(--text-muted);font-size:12px;">Belum ada notifikasi</div>'}
        </div>
      </div>
      <span class="odoo-avatar-sm" title="${escapeHtml(user.fullName)} (${escapeHtml(user.roleName)})">${initial}</span>
      <button class="btn btn-sm" id="btn-change-pw" title="Ganti Password">Ubah Password</button>
      <button class="btn btn-sm" id="btn-logout">Keluar</button>
    </div>
  `;

  headerEl.querySelector('#btn-sidebar-toggle').onclick = () => { if (onToggleSidebar) onToggleSidebar(); };
  headerEl.querySelector('#btn-app-launcher').onclick = onOpenHome;
  headerEl.querySelector('#btn-change-pw').onclick = () => {
    const ov = document.createElement('div');
    ov.className = 'modal-overlay';
    ov.innerHTML = `
      <div class="modal-card" style="width:min(380px,94vw);padding:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong>Ganti Password Mandiri</strong>
          <button type="button" class="btn btn-sm cp-close">Tutup</button>
        </div>
        <div class="form-group"><label>Password Saat Ini</label><input type="password" id="cp-old" /></div>
        <div class="form-group"><label>Password Baru (min. 6 karakter)</label><input type="password" id="cp-new" /></div>
        <button type="button" id="cp-save" class="btn btn-primary" style="width:100%;justify-content:center;">Simpan Password</button>
      </div>
    `;
    document.body.appendChild(ov);
    ov.querySelector('.cp-close').onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#cp-save').onclick = async () => {
      try {
        const res = await apiRequest('/api/v1/auth/change-password', {
          method: 'POST',
          body: { currentPassword: ov.querySelector('#cp-old').value, newPassword: ov.querySelector('#cp-new').value }
        });
        showToast(res.data.message, 'success');
        ov.remove();
      } catch (err) { showToast(err.message, 'error'); }
    };
  };
  headerEl.querySelectorAll('[data-go]').forEach((b) => {
    b.onclick = () => onNavigate(b.dataset.go);
  });
  headerEl.querySelector('#btn-theme-toggle').onclick = onToggleTheme;
  headerEl.querySelector('#quick-bg-select').onchange = (e) => onChangeBg(e.target.value);
  headerEl.querySelector('#btn-logout').onclick = onLogout;

  const bell = headerEl.querySelector('#btn-notif-bell');
  const dd = headerEl.querySelector('#notif-dropdown');
  bell.onclick = (e) => {
    e.stopPropagation();
    dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
  };
  if (window.__erpNotifDocClick) {
    document.removeEventListener('click', window.__erpNotifDocClick);
  }
  window.__erpNotifDocClick = (e) => {
    if (dd.style.display !== 'none' && !headerEl.contains(e.target)) {
      dd.style.display = 'none';
    }
  };
  document.addEventListener('click', window.__erpNotifDocClick);

  const readAllBtn = headerEl.querySelector('#btn-notif-read-all');
  if (readAllBtn) {
    readAllBtn.onclick = async (e) => {
      e.stopPropagation();
      try {
        await apiRequest('/api/v1/notifications/read-all', { method: 'POST', body: {} });
        if (onNotificationsUpdated) await onNotificationsUpdated();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  headerEl.querySelectorAll('.notif-item.unread').forEach((item) => {
    item.onclick = async (e) => {
      e.stopPropagation();
      try {
        await apiRequest(`/api/v1/notifications/${encodeURIComponent(item.dataset.nid)}/read`, { method: 'PATCH', body: {} });
        if (onNotificationsUpdated) await onNotificationsUpdated();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  });
}
