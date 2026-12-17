import { apiRequest } from '../api.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { showToast } from '../components/toast.js';
import { escapeHtml } from '../utils.js';

function isUserActive(val) {
  return val === true || val === 1 || val === '1' || val === 'true';
}

function openCreateUserModal({ roles, onCreated }) {
  const ov = document.createElement('div');
  ov.className = 'modal-overlay';
  ov.style.zIndex = '10050';
  ov.innerHTML = `
    <div class="modal-card" style="width:min(460px,95vw);padding:0;overflow:hidden;">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:14.5px;">Tambah Pengguna Baru</strong>
        <button type="button" class="btn btn-sm cu-close">Tutup</button>
      </div>
      <form id="cu-form" style="padding:16px;display:flex;flex-direction:column;gap:10px;">
        <div class="form-group"><label>Username *</label><input name="username" required placeholder="mis. budi.santoso" /></div>
        <div class="form-group"><label>Nama Lengkap *</label><input name="full_name" required placeholder="Budi Santoso" /></div>
        <div class="form-group"><label>Email *</label><input type="email" name="email" required placeholder="budi@perusahaan.com" /></div>
        <div class="form-group">
          <label>Role *</label>
          <select name="role_id" required>
            ${roles.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Password Awal * (minimal 8 karakter)</label><input type="password" name="password" minlength="8" required placeholder="Minimal 8 karakter" /></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
          <button type="button" class="btn cu-close">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Pengguna</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(ov);
  ov.querySelectorAll('.cu-close').forEach((b) => { b.onclick = () => ov.remove(); });
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#cu-form').onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target).entries());
    try {
      await apiRequest('/api/v1/users', { method: 'POST', body });
      showToast('Pengguna baru berhasil ditambahkan', 'success');
      ov.remove();
      if (onCreated) await onCreated();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

function openResetPasswordModal(userRow) {
  const ov = document.createElement('div');
  ov.className = 'modal-overlay';
  ov.style.zIndex = '10050';
  ov.innerHTML = `
    <div class="modal-card" style="width:min(400px,94vw);padding:0;overflow:hidden;">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <strong style="font-size:14px;">Reset Password: ${escapeHtml(userRow.username)}</strong>
        <button type="button" class="btn btn-sm rp-close">Tutup</button>
      </div>
      <form id="rp-form" style="padding:16px;display:flex;flex-direction:column;gap:10px;">
        <div class="form-group">
          <label>Password Baru * (minimal 8 karakter)</label>
          <input type="password" name="newPassword" minlength="8" required placeholder="Masukkan password baru..." />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn rp-close">Batal</button>
          <button type="submit" class="btn btn-primary">Reset Password</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(ov);
  ov.querySelectorAll('.rp-close').forEach((b) => { b.onclick = () => ov.remove(); });
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#rp-form').onsubmit = async (e) => {
    e.preventDefault();
    const newPassword = String(new FormData(e.target).get('newPassword') || '');
    try {
      const res = await apiRequest(`/api/v1/users/${encodeURIComponent(userRow.id)}/reset-password`, {
        method: 'POST',
        body: { newPassword }
      });
      showToast(res.data?.message || 'Password berhasil direset', 'success');
      ov.remove();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };
}

async function openRolePermissionsModal(roleRow) {
  let allPerms = [];
  let rolePerms = [];
  try {
    const [allRes, rpRes] = await Promise.all([
      apiRequest('/api/v1/roles/permissions'),
      apiRequest(`/api/v1/roles/${encodeURIComponent(roleRow.id)}/permissions`)
    ]);
    allPerms = allRes.data || [];
    rolePerms = rpRes.data || [];
  } catch (err) {
    return showToast('Gagal memuat matriks hak akses: ' + err.message, 'error');
  }

  const selected = new Set(rolePerms.map((rp) => rp.permission_id));
  const isSuper = roleRow.code === 'super_admin';

  const byModule = {};
  for (const p of allPerms) {
    if (!byModule[p.module]) byModule[p.module] = [];
    byModule[p.module].push(p);
  }
  const modules = Object.keys(byModule).sort();

  const ov = document.createElement('div');
  ov.className = 'modal-overlay';
  ov.style.zIndex = '10050';
  ov.innerHTML = `
    <div class="modal-card" style="width:min(760px,96vw);max-height:88vh;display:flex;flex-direction:column;padding:0;overflow:hidden;">
      <div style="padding:12px 16px;border-bottom:1px solid var(--border-color);background:var(--bg-muted);display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong style="font-size:14.5px;">Matriks Hak Akses (RBAC): ${escapeHtml(roleRow.name)}</strong>
          <div style="font-size:11.5px;color:var(--text-secondary);">Kode: ${escapeHtml(roleRow.code)}${isSuper ? ' • Super Admin selalu memiliki akses penuh' : ''}</div>
        </div>
        <button type="button" class="btn btn-sm rm-close">Tutup</button>
      </div>
      <div style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--border-color);gap:8px;flex-wrap:wrap;">
        <span style="font-size:12px;color:var(--text-secondary);">Centang izin akses per modul &amp; aksi untuk role ini</span>
        ${!isSuper ? `
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm" id="rm-check-all">Pilih Semua</button>
            <button type="button" class="btn btn-sm" id="rm-uncheck-all">Kosongkan</button>
          </div>
        ` : ''}
      </div>
      <div style="padding:14px 16px;overflow-y:auto;flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px;">
        ${modules.map((mod) => `
          <div style="border:1px solid var(--border-color);border-radius:8px;padding:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:12.5px;text-transform:uppercase;color:var(--accent);">${escapeHtml(mod)}</strong>
              ${!isSuper ? `<button type="button" class="btn btn-sm rm-mod-toggle" data-mod="${escapeHtml(mod)}" style="padding:2px 6px;font-size:11px;">Toggle</button>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${byModule[mod].map((p) => {
                const checked = isSuper || selected.has(p.id);
                return `
                  <label style="display:inline-flex;align-items:center;gap:5px;padding:3px 7px;border:1px solid var(--border-color);border-radius:6px;font-size:12px;cursor:${isSuper ? 'default' : 'pointer'};">
                    <input type="checkbox" class="rm-perm-chk" data-mod="${escapeHtml(mod)}" value="${escapeHtml(p.id)}" ${checked ? 'checked' : ''} ${isSuper ? 'disabled' : ''} />
                    <span>${escapeHtml(p.action)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>
        `).join('')}
      </div>
      <div style="padding:12px 16px;border-top:1px solid var(--border-color);display:flex;justify-content:flex-end;gap:8px;background:var(--bg-muted);">
        <button type="button" class="btn rm-close">Tutup</button>
        ${!isSuper ? '<button type="button" class="btn btn-primary" id="rm-save">Simpan Hak Akses</button>' : ''}
      </div>
    </div>
  `;
  document.body.appendChild(ov);
  ov.querySelectorAll('.rm-close').forEach((b) => { b.onclick = () => ov.remove(); });
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };

  if (!isSuper) {
    ov.querySelector('#rm-check-all').onclick = () => {
      ov.querySelectorAll('.rm-perm-chk').forEach((c) => { c.checked = true; });
    };
    ov.querySelector('#rm-uncheck-all').onclick = () => {
      ov.querySelectorAll('.rm-perm-chk').forEach((c) => { c.checked = false; });
    };
    ov.querySelectorAll('.rm-mod-toggle').forEach((btn) => {
      btn.onclick = () => {
        const chks = Array.from(ov.querySelectorAll(`.rm-perm-chk[data-mod="${btn.dataset.mod}"]`));
        const allChecked = chks.every((c) => c.checked);
        chks.forEach((c) => { c.checked = !allChecked; });
      };
    });
    ov.querySelector('#rm-save').onclick = async () => {
      const permissionIds = Array.from(ov.querySelectorAll('.rm-perm-chk:checked')).map((c) => c.value);
      try {
        await apiRequest(`/api/v1/roles/${encodeURIComponent(roleRow.id)}/permissions`, {
          method: 'PUT',
          body: { permissionIds, scope: 'all' }
        });
        showToast(`Hak akses role ${roleRow.name} disimpan (${permissionIds.length} izin)`, 'success');
        ov.remove();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }
}

export async function renderUsersRolesPage(container) {
  let activeTab = 'users';

  async function draw() {
    const [uRes, rRes] = await Promise.all([
      apiRequest('/api/v1/users'),
      apiRequest('/api/v1/roles')
    ]);
    const users = (uRes.data || []).map((u) => ({
      ...u,
      is_active: isUserActive(u.is_active) ? 'true' : 'false'
    }));
    const roles = rRes.data || [];

    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'users' ? 'active' : ''}" data-urtab="users">Users (${users.length})</button>
          <button class="tab-pill ${activeTab === 'roles' ? 'active' : ''}" data-urtab="roles">Roles &amp; RBAC (${roles.length})</button>
        </div>
        <div id="ur-dt-root"></div>
      </div>
    `;

    container.querySelectorAll('[data-urtab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.urtab; draw(); };
    });

    const dtRoot = container.querySelector('#ur-dt-root');
    if (activeTab === 'users') {
      renderInlineDataTable(dtRoot, {
        title: 'Manajemen Pengguna',
        model: 'users',
        columns: [
          { key: 'username', label: 'Username', editable: false },
          { key: 'full_name', label: 'Nama Lengkap' },
          { key: 'email', label: 'Email' },
          { key: 'role_id', label: 'Role', type: 'select', options: roles.map((r) => ({ value: r.id, label: r.name })), render: (v, r) => escapeHtml(r.role_name || '-') },
          {
            key: 'is_active',
            label: 'Status',
            type: 'select',
            options: [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }],
            render: (v) => isUserActive(v)
              ? '<span class="badge badge-success">Aktif</span>'
              : '<span class="badge badge-danger">Nonaktif</span>'
          }
        ],
        rows: users,
        searchPlaceholder: 'Cari user...',
        extraButtons: [
          {
            label: '+ Tambah User',
            onClick: () => openCreateUserModal({ roles, onCreated: draw })
          }
        ],
        customActions: [
          {
            label: 'Reset Password',
            onClick: (row) => openResetPasswordModal(row)
          }
        ],
        onSaveRow: async (orig, payload) => {
          await apiRequest(`/api/v1/users/${encodeURIComponent(orig.id)}`, {
            method: 'PUT',
            body: {
              full_name: payload.full_name,
              email: payload.email,
              role_id: payload.role_id,
              is_active: isUserActive(payload.is_active)
            }
          });
          await draw();
        },
        onDeleteRow: async (orig) => {
          await apiRequest(`/api/v1/users/${encodeURIComponent(orig.id)}`, { method: 'DELETE' });
          await draw();
        }
      });
    } else {
      renderInlineDataTable(dtRoot, {
        title: 'Roles & Hak Akses (RBAC)',
        model: 'roles',
        columns: [
          { key: 'code', label: 'Kode Role' },
          { key: 'name', label: 'Nama Role' },
          { key: 'description', label: 'Deskripsi' }
        ],
        rows: roles,
        searchPlaceholder: 'Cari role...',
        customActions: [
          {
            label: 'Atur Hak Akses',
            onClick: (row) => openRolePermissionsModal(row)
          }
        ],
        onCreateRow: async (payload) => {
          await apiRequest('/api/v1/roles', {
            method: 'POST',
            body: {
              code: payload.code,
              name: payload.name,
              description: payload.description || ''
            }
          });
          await draw();
        }
      });
    }
  }

  await draw();
}
