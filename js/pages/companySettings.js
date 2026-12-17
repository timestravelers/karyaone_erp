import { apiRequest, getToken, getSelectedDatabase, setSelectedDatabase, setToken, buildDemoBackupBlob } from '../api.js';
import { showToast } from '../components/toast.js';
import { BG_THEMES, setBackgroundTheme, toggleUserTheme } from '../theme.js';
import { renderInlineDataTable } from '../components/inlineDataTable.js';
import { escapeHtml } from '../utils.js';

export async function renderCompanySettingsPage(container, {
  theme, bgTheme, user, initialTab = 'profile',
  onThemeChanged, onBgChanged, onCompanyUpdated, onErpConfigUpdated, onOpenMasterEntity
}) {
  const [compRes, seqRes, cfgRes] = await Promise.all([
    apiRequest('/api/v1/company/settings'),
    apiRequest('/api/v1/company/sequences'),
    apiRequest('/api/v1/company/erp-config').catch(() => ({ data: null, meta: null }))
  ]);
  const c = compRes.data;
  const sequences = seqRes.data;
  let erpConfig = cfgRes.data || {
    business_profile: 'manufacturing',
    show_material_price: false,
    modules: {},
    master_tabs: {},
    dropdown_options: {}
  };
  let erpMeta = cfgRes.meta || { modules: [], master_tabs: [], dropdowns: [], profiles: {} };

  const validTabs = ['profile', 'modules', 'options', 'theme', 'branding', 'numbering', 'backup'];
  let activeTab = validTabs.includes(initialTab) ? initialTab : 'profile';
  let logoData = c.logo_data || '';

  async function render() {
    container.innerHTML = `
      <div class="card">
        <div class="tabs-bar">
          <button class="tab-pill ${activeTab === 'profile' ? 'active' : ''}" data-tab="profile">Profil Perusahaan</button>
          <button class="tab-pill ${activeTab === 'modules' ? 'active' : ''}" data-tab="modules">Modul &amp; Profil Usaha</button>
          <button class="tab-pill ${activeTab === 'options' ? 'active' : ''}" data-tab="options">Tipe, Unit &amp; Opsi</button>
          <button class="tab-pill ${activeTab === 'theme' ? 'active' : ''}" data-tab="theme">Background &amp; Theme</button>
          <button class="tab-pill ${activeTab === 'branding' ? 'active' : ''}" data-tab="branding">Logo &amp; Laporan</button>
          <button class="tab-pill ${activeTab === 'numbering' ? 'active' : ''}" data-tab="numbering">Penomoran Dokumen</button>
          <button class="tab-pill ${activeTab === 'backup' ? 'active' : ''}" data-tab="backup">Backup &amp; Restore</button>
        </div>
        <div id="settings-tab-body"></div>
      </div>
    `;

    container.querySelectorAll('.tab-pill').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.tab; render(); };
    });

    const body = container.querySelector('#settings-tab-body');

    if (activeTab === 'profile') {
      body.innerHTML = `
        <form id="comp-profile-form">
          <div class="form-grid">
            <div class="form-group"><label>Nama Perusahaan *</label><input name="name" value="${escapeHtml(c.name || '')}" required /></div>
            <div class="form-group"><label>Nama Legal</label><input name="legal_name" value="${escapeHtml(c.legal_name || '')}" /></div>
            <div class="form-group"><label>NPWP</label><input name="tax_number" value="${escapeHtml(c.tax_number || '')}" /></div>
            <div class="form-group"><label>Email</label><input type="email" name="email" value="${escapeHtml(c.email || '')}" /></div>
            <div class="form-group"><label>Telepon</label><input name="phone" value="${escapeHtml(c.phone || '')}" /></div>
            <div class="form-group"><label>Website</label><input name="website" value="${escapeHtml(c.website || '')}" /></div>
            <div class="form-group"><label>Mata Uang Default</label><input name="default_currency_code" value="${escapeHtml(c.default_currency_code || 'IDR')}" /></div>
            <div class="form-group"><label>Zona Waktu</label><input name="timezone" value="${escapeHtml(c.timezone || 'Asia/Jakarta')}" /></div>
          </div>
          <div class="form-group"><label>Alamat</label><textarea name="address" rows="2">${escapeHtml(c.address || '')}</textarea></div>
          <div style="display:flex;justify-content:flex-end;margin-top:10px;">
            <button type="submit" class="btn btn-primary">Simpan Profil</button>
          </div>
        </form>
      `;
      body.querySelector('#comp-profile-form').onsubmit = async (e) => {
        e.preventDefault();
        const res = await apiRequest('/api/v1/company/settings', { method: 'PUT', body: Object.fromEntries(new FormData(e.target).entries()) });
        showToast('Profil perusahaan disimpan', 'success');
        if (onCompanyUpdated) onCompanyUpdated(res.data);
      };
    } else if (activeTab === 'modules') {
      const profiles = erpMeta.profiles || {};
      const moduleDefs = erpMeta.modules || [];
      const tabDefs = erpMeta.master_tabs || [];
      const curProfile = erpConfig.business_profile || 'manufacturing';
      const curMods = erpConfig.modules || {};
      const curTabs = erpConfig.master_tabs || {};

      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div>
            <h3 style="margin:0 0 4px 0;font-size:15px;">Profil Usaha / Kategori Perusahaan</h3>
            <p style="margin:0 0 10px 0;font-size:12.5px;color:var(--text-secondary);">Pilih jenis usaha agar sistem otomatis menyesuaikan modul dan tab Master Data yang tampil. Anda tetap bisa mengatur centang secara manual.</p>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;">
              ${Object.entries(profiles).map(([key, p]) => `
                <label style="display:flex;gap:10px;align-items:flex-start;padding:12px;border:2px solid ${curProfile === key ? 'var(--accent)' : 'var(--border-color)'};border-radius:10px;cursor:pointer;background:${curProfile === key ? 'var(--bg-muted)' : 'transparent'};">
                  <input type="radio" name="business_profile" value="${escapeHtml(key)}" ${curProfile === key ? 'checked' : ''} style="margin-top:3px;" />
                  <div>
                    <div style="font-weight:700;font-size:13px;">${escapeHtml(p.label)}</div>
                    <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">${escapeHtml(p.description)}</div>
                  </div>
                </label>
              `).join('')}
            </div>
          </div>

          <div style="padding:12px 14px;border:1px solid var(--border-color);border-radius:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-weight:700;font-size:13.5px;">Tampilkan Kolom Harga pada Material &amp; Pencarian PR</div>
              <div style="font-size:12px;color:var(--text-secondary);">Jika dimatikan, kolom <em>Harga Standar</em> di Master Material dan harga pada popup pilih item PR akan disembunyikan.</div>
            </div>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;font-size:13px;">
              <input type="checkbox" id="cfg-show-price" ${erpConfig.show_material_price ? 'checked' : ''} />
              <span>${erpConfig.show_material_price ? 'Ditampilkan' : 'Disembunyikan'}</span>
            </label>
          </div>

          <div>
            <h3 style="margin:0 0 8px 0;font-size:15px;">Modul Utama yang Ditampilkan</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;">
              ${moduleDefs.map((m) => {
                const locked = m.id === 'settings' || m.id === 'administration';
                const checked = locked ? true : curMods[m.id] !== false;
                return `
                  <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border-color);border-radius:8px;cursor:${locked ? 'not-allowed' : 'pointer'};opacity:${locked ? '0.7' : '1'};">
                    <input type="checkbox" class="cfg-mod-chk" data-mod="${escapeHtml(m.id)}" ${checked ? 'checked' : ''} ${locked ? 'disabled' : ''} />
                    <span style="font-size:13px;">${escapeHtml(m.label)}</span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>

          <div>
            <h3 style="margin:0 0 8px 0;font-size:15px;">Tab Master Data yang Ditampilkan</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;">
              ${tabDefs.map((t) => `
                <label style="display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border-color);border-radius:8px;cursor:pointer;">
                  <input type="checkbox" class="cfg-tab-chk" data-mtab="${escapeHtml(t.id)}" ${curTabs[t.id] !== false ? 'checked' : ''} />
                  <span style="font-size:13px;">${escapeHtml(t.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;">
            <button type="button" id="btn-save-erp-modules" class="btn btn-primary">Simpan Pengaturan Modul</button>
          </div>
        </div>
      `;

      body.querySelectorAll('input[name="business_profile"]').forEach((r) => {
        r.onchange = () => {
          const picked = r.value;
          erpConfig.business_profile = picked;
          const preset = profiles[picked];
          if (preset && preset.modules) erpConfig.modules = Object.assign({}, preset.modules);
          if (preset && preset.master_tabs) erpConfig.master_tabs = Object.assign({}, preset.master_tabs);
          render();
        };
      });

      const priceChk = body.querySelector('#cfg-show-price');
      priceChk.onchange = () => {
        erpConfig.show_material_price = priceChk.checked;
        priceChk.nextElementSibling.textContent = priceChk.checked ? 'Ditampilkan' : 'Disembunyikan';
      };

      body.querySelectorAll('.cfg-mod-chk').forEach((chk) => {
        chk.onchange = () => {
          erpConfig.modules = erpConfig.modules || {};
          erpConfig.modules[chk.dataset.mod] = chk.checked;
          erpConfig.business_profile = 'custom';
        };
      });
      body.querySelectorAll('.cfg-tab-chk').forEach((chk) => {
        chk.onchange = () => {
          erpConfig.master_tabs = erpConfig.master_tabs || {};
          erpConfig.master_tabs[chk.dataset.mtab] = chk.checked;
          erpConfig.business_profile = 'custom';
        };
      });

      body.querySelector('#btn-save-erp-modules').onclick = async () => {
        try {
          const res = await apiRequest('/api/v1/company/erp-config', {
            method: 'PUT',
            body: {
              business_profile: erpConfig.business_profile,
              show_material_price: Boolean(erpConfig.show_material_price),
              modules: erpConfig.modules,
              master_tabs: erpConfig.master_tabs
            }
          });
          erpConfig = res.data;
          erpMeta = res.meta || erpMeta;
          showToast('Pengaturan modul & tampilan berhasil disimpan', 'success');
          if (onErpConfigUpdated) onErpConfigUpdated(erpConfig, erpMeta);
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    } else if (activeTab === 'options') {
      const ddDefs = erpMeta.dropdowns || [];
      const ddOpts = erpConfig.dropdown_options || {};

      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <h3 style="margin:0;font-size:15px;">Kelola Opsi Dropdown (Tipe, Kategori Unit, dll.)</h3>
              <p style="margin:2px 0 0 0;font-size:12.5px;color:var(--text-secondary);">Tambahkan atau hapus pilihan untuk dropdown Tipe Material, Kategori Unit/UOM, Vendor, Gudang, dan lainnya.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" id="btn-go-uoms">+ Tambah Satuan / UOM</button>
              <button type="button" class="btn btn-sm" id="btn-go-cats">+ Tambah Kategori Material</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;">
            ${ddDefs.map((d) => {
              const vals = Array.isArray(ddOpts[d.key]) ? ddOpts[d.key] : (d.defaults || []);
              return `
                <div style="border:1px solid var(--border-color);border-radius:10px;padding:12px;">
                  <div style="font-weight:700;font-size:13.5px;margin-bottom:8px;">${escapeHtml(d.label)}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
                    ${vals.map((v, idx) => `
                      <span class="badge badge-info" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:4px 8px;">
                        ${escapeHtml(v)}
                        <button type="button" class="dd-del-btn" data-key="${escapeHtml(d.key)}" data-idx="${idx}" style="border:none;background:transparent;color:inherit;cursor:pointer;font-weight:700;padding:0;line-height:1;" title="Hapus">&times;</button>
                      </span>
                    `).join('')}
                  </div>
                  <div style="display:flex;gap:6px;">
                    <input type="text" class="dd-add-inp" data-key="${escapeHtml(d.key)}" placeholder="Tambah opsi baru..." style="flex:1;padding:6px 8px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-card);color:var(--text-primary);font-size:12.5px;" />
                    <button type="button" class="btn btn-sm dd-add-btn" data-key="${escapeHtml(d.key)}">+ Tambah</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div style="display:flex;justify-content:flex-end;">
            <button type="button" id="btn-save-erp-options" class="btn btn-primary">Simpan Semua Opsi Dropdown</button>
          </div>
        </div>
      `;

      const goUoms = body.querySelector('#btn-go-uoms');
      if (goUoms) goUoms.onclick = () => { if (onOpenMasterEntity) onOpenMasterEntity('uoms'); };
      const goCats = body.querySelector('#btn-go-cats');
      if (goCats) goCats.onclick = () => { if (onOpenMasterEntity) onOpenMasterEntity('product_categories'); };

      body.querySelectorAll('.dd-add-btn').forEach((btn) => {
        btn.onclick = () => {
          const key = btn.dataset.key;
          const inp = body.querySelector(`.dd-add-inp[data-key="${key}"]`);
          const val = (inp ? inp.value : '').trim();
          if (!val) return;
          erpConfig.dropdown_options = erpConfig.dropdown_options || {};
          const cur = Array.isArray(erpConfig.dropdown_options[key])
            ? erpConfig.dropdown_options[key].slice()
            : ((ddDefs.find((d) => d.key === key) || {}).defaults || []).slice();
          if (!cur.includes(val)) cur.push(val);
          erpConfig.dropdown_options[key] = cur;
          render();
        };
      });

      body.querySelectorAll('.dd-del-btn').forEach((btn) => {
        btn.onclick = () => {
          const key = btn.dataset.key;
          const idx = Number(btn.dataset.idx);
          erpConfig.dropdown_options = erpConfig.dropdown_options || {};
          const cur = Array.isArray(erpConfig.dropdown_options[key])
            ? erpConfig.dropdown_options[key].slice()
            : ((ddDefs.find((d) => d.key === key) || {}).defaults || []).slice();
          if (cur.length <= 1) {
            return showToast('Minimal harus ada 1 opsi tersisa', 'error');
          }
          cur.splice(idx, 1);
          erpConfig.dropdown_options[key] = cur;
          render();
        };
      });

      body.querySelector('#btn-save-erp-options').onclick = async () => {
        try {
          const res = await apiRequest('/api/v1/company/erp-config', {
            method: 'PUT',
            body: { dropdown_options: erpConfig.dropdown_options }
          });
          erpConfig = res.data;
          erpMeta = res.meta || erpMeta;
          showToast('Opsi dropdown berhasil disimpan', 'success');
          if (onErpConfigUpdated) onErpConfigUpdated(erpConfig, erpMeta);
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    } else if (activeTab === 'theme') {
      body.innerHTML = `
        <div class="form-group">
          <label>Mode Tampilan (Day / Night)</label>
          <div style="display:flex;gap:10px;margin-top:4px;">
            <button class="btn ${theme === 'light' ? 'btn-primary' : ''}" id="set-light">Light Mode</button>
            <button class="btn ${theme === 'dark' ? 'btn-primary' : ''}" id="set-dark">Dark Mode</button>
          </div>
        </div>
        <div class="form-group" style="margin-top:16px;">
          <label>Pilih Background Theme</label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
            ${BG_THEMES.map((b) => `
              <div class="bg-swatch ${bgTheme === b.id ? 'active' : ''}" data-bg="${b.id}">
                <span>${b.icon}</span><span>${b.label}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      body.querySelector('#set-light').onclick = async () => { if (theme !== 'light') { const n = await toggleUserTheme(theme); onThemeChanged(n); } };
      body.querySelector('#set-dark').onclick = async () => { if (theme !== 'dark') { const n = await toggleUserTheme(theme); onThemeChanged(n); } };
      body.querySelectorAll('.bg-swatch').forEach((el) => {
        el.onclick = () => {
          const nextBg = setBackgroundTheme(el.dataset.bg);
          onBgChanged(nextBg);
        };
      });
    } else if (activeTab === 'branding') {
      body.innerHTML = `
        <form id="comp-brand-form">
          <div class="form-grid">
            <div class="form-group"><label>Upload Logo Perusahaan</label><input type="file" id="logo-file-input" accept="image/*" /></div>
            <div class="form-group"><label>Report Header</label><input name="report_header" value="${escapeHtml(c.report_header || '')}" /></div>
            <div class="form-group"><label>Report Footer</label><input name="report_footer" value="${escapeHtml(c.report_footer || '')}" /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:10px;">
            <button type="submit" class="btn btn-primary">Simpan Branding</button>
          </div>
        </form>
      `;
      body.querySelector('#logo-file-input').onchange = (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => { logoData = r.result; };
        r.readAsDataURL(f);
      };
      body.querySelector('#comp-brand-form').onsubmit = async (e) => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        if (logoData) payload.logo_data = logoData;
        const res = await apiRequest('/api/v1/company/settings', { method: 'PUT', body: payload });
        showToast('Branding disimpan', 'success');
        if (onCompanyUpdated) onCompanyUpdated(res.data);
      };
    } else if (activeTab === 'numbering') {
      renderInlineDataTable(body, {
        title: 'Penomoran Dokumen Otomatis',
        rows: sequences,
        columns: [
          { key: 'document_type', label: 'Tipe Dokumen', editable: false },
          { key: 'prefix', label: 'Prefix', type: 'text' },
          { key: 'format_pattern', label: 'Format Pola', type: 'text' },
          { key: 'next_seq', label: 'Seq Berikutnya', type: 'number' }
        ],
        onSaveRow: async (orig, updated) => {
          await apiRequest(`/api/v1/company/sequences/${orig.id}`, { method: 'PUT', body: updated });
          const r = await apiRequest('/api/v1/company/sequences');
          sequences.splice(0, sequences.length, ...r.data);
          render();
        }
      });
    } else if (activeTab === 'backup') {
      body.innerHTML = '<div style="padding:14px;color:var(--text-secondary);">Memuat daftar bagian database...</div>';
      let backupMeta = { dialect: '-', totalTables: 0, groups: [] };
      let dbListMeta = { databases: [], defaultDatabase: '' };
      try {
        const [metaRes, dbRes] = await Promise.all([
          apiRequest('/api/v1/system/backup/groups'),
          apiRequest('/api/v1/databases').catch(() => ({ data: { databases: [], defaultDatabase: '' } }))
        ]);
        backupMeta = metaRes.data || backupMeta;
        dbListMeta = dbRes.data || dbListMeta;
      } catch (err) {
        body.innerHTML = `<div class="state-notice-card is-warning"><div class="state-notice-icon">&#128274;</div><p style="margin:0;">${escapeHtml(err.message)}</p></div>`;
        return;
      }

      const groups = backupMeta.groups || [];
      let loadedSnapshot = null;

      const curDbName = getSelectedDatabase() || dbListMeta.defaultDatabase || '';
      const dbOptionsHtml = (dbListMeta.databases || []).map((name) =>
        `<option value="${escapeHtml(name)}" ${name === curDbName ? 'selected' : ''}>${escapeHtml(name)}${name === dbListMeta.defaultDatabase ? ' (default)' : ''}</option>`
      ).join('');

      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:20px;">
          <div style="border:1px solid var(--border-color);border-radius:10px;padding:16px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
              <div>
                <h3 style="margin:0 0 4px 0;font-size:15.5px;">Manajemen Database (Khusus Admin)</h3>
                <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Pilih database aktif atau buat database perusahaan baru. Fitur ini disembunyikan dari halaman login user.</p>
              </div>
              <button type="button" class="btn btn-primary" id="btn-admin-create-db">+ Buat Database Baru</button>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px;">
              <select id="admin-db-select" style="min-width:240px;">${dbOptionsHtml || '<option value="">Default Server</option>'}</select>
              <button type="button" class="btn" id="btn-admin-switch-db">Pindah ke Database Ini</button>
            </div>
          </div>

          <div style="border:1px solid var(--border-color);border-radius:10px;padding:16px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
              <div>
                <h3 style="margin:0 0 4px 0;font-size:15.5px;">Backup Database</h3>
                <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">Unduh cadangan database dalam format JSON (Engine aktif: <strong>${escapeHtml(backupMeta.dialect)}</strong>, ${backupMeta.totalTables} tabel).</p>
              </div>
              <button type="button" class="btn btn-primary" id="btn-backup-full">Download Backup Full</button>
            </div>
            <div style="border-top:1px solid var(--border-color);padding-top:12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                <strong style="font-size:13px;">Backup Per Bagian (Pilih Kategori)</strong>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-sm" id="bk-check-all">Pilih Semua</button>
                  <button type="button" class="btn btn-sm" id="bk-uncheck-all">Kosongkan</button>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin-bottom:12px;">
                ${groups.map((g) => `
                  <label style="display:flex;gap:8px;align-items:flex-start;padding:9px 11px;border:1px solid var(--border-color);border-radius:8px;cursor:pointer;">
                    <input type="checkbox" class="bk-group-chk" value="${escapeHtml(g.id)}" checked style="margin-top:3px;" />
                    <div>
                      <div style="font-weight:600;font-size:12.5px;">${escapeHtml(g.label)} <span style="color:var(--text-secondary);font-weight:400;">(${g.tableCount} tabel)</span></div>
                      <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;">${escapeHtml(g.description)}</div>
                    </div>
                  </label>
                `).join('')}
              </div>
              <button type="button" class="btn" id="btn-backup-partial">Download Backup Bagian Terpilih</button>
            </div>
          </div>

          <div style="border:1px solid var(--border-color);border-radius:10px;padding:16px;">
            <h3 style="margin:0 0 4px 0;font-size:15.5px;">Restore Database (Full / Per Bagian)</h3>
            <p style="margin:0 0 12px 0;font-size:12.5px;color:var(--text-secondary);">Pilih file <code>.json</code> hasil backup KaryaONE ERP. Anda bisa me-restore seluruh isi file atau memilih bagian tertentu saja.</p>
            <div class="form-grid" style="align-items:end;">
              <div class="form-group">
                <label>File Backup (.json)</label>
                <input type="file" id="rs-file-input" accept=".json,application/json" />
              </div>
              <div class="form-group">
                <label>Mode Restore</label>
                <select id="rs-strategy">
                  <option value="merge">Merge (Aman — tambah &amp; perbarui baris yang ada)</option>
                  <option value="replace">Replace (Hapus isi tabel terpilih lalu ganti dari backup)</option>
                </select>
              </div>
            </div>
            <div id="rs-preview" style="display:none;margin-top:12px;padding:12px;border-radius:8px;background:var(--bg-muted);border:1px solid var(--border-color);"></div>
            <div id="rs-result" style="display:none;margin-top:12px;padding:12px;border-radius:8px;border:1px solid var(--border-color);"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
              <button type="button" class="btn btn-primary" id="btn-restore-run" disabled>Jalankan Restore</button>
            </div>
          </div>
        </div>
      `;

      async function downloadBackup(mode, selectedGroups) {
        const blob = buildDemoBackupBlob(mode, selectedGroups);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const dateTag = new Date().toISOString().slice(0, 10);
        a.download = `karyaone-backup-${mode === 'full' ? 'full' : 'bagian'}-${dateTag}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(mode === 'full' ? 'Backup full berhasil diunduh' : `Backup ${selectedGroups.length} bagian berhasil diunduh`, 'success');
      }

      const switchBtn = body.querySelector('#btn-admin-switch-db');
      if (switchBtn) {
        switchBtn.onclick = () => {
          const picked = body.querySelector('#admin-db-select').value;
          if (!picked) return;
          if (picked === curDbName) return showToast(`Sudah berada di database "${picked}"`, 'warning');
          const ok = window.confirm(`Pindah ke database "${picked}"? Anda akan diarahkan ke halaman login database tersebut.`);
          if (!ok) return;
          setSelectedDatabase(picked);
          setToken('');
          window.location.hash = '';
          window.location.reload();
        };
      }
      const createDbBtn = body.querySelector('#btn-admin-create-db');
      if (createDbBtn) {
        createDbBtn.onclick = () => {
          const ov = document.createElement('div');
          ov.className = 'modal-overlay';
          ov.style.zIndex = '10050';
          ov.innerHTML = `
            <div class="modal-card" style="width:min(420px,94vw);padding:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                <strong style="font-size:15px;">Buat Database Baru</strong>
                <button type="button" class="btn btn-sm adb-close">Tutup</button>
              </div>
              <div class="form-group">
                <label>Mode / Environment</label>
                <select id="adb-env">
                  <option value="production">Production (Operasional Resmi)</option>
                  <option value="development">Development (Uji Coba / Dev)</option>
                </select>
              </div>
              <div class="form-group">
                <label>Nama Database</label>
                <input id="adb-name" placeholder="Contoh: karyaone_pt_abc" />
                <small style="color:var(--text-secondary);font-size:11px;">Gunakan huruf kecil, angka, dan underscore (_).</small>
              </div>
              <button type="button" id="adb-submit" class="btn btn-primary" style="width:100%;justify-content:center;margin-top:8px;">Buat &amp; Inisialisasi Database</button>
            </div>
          `;
          document.body.appendChild(ov);
          ov.querySelectorAll('.adb-close').forEach((b) => { b.onclick = () => ov.remove(); });
          ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
          ov.querySelector('#adb-submit').onclick = async () => {
            const btn = ov.querySelector('#adb-submit');
            const name = ov.querySelector('#adb-name').value.trim();
            const environment = ov.querySelector('#adb-env').value;
            if (!name) return showToast('Nama database wajib diisi', 'error');
            btn.disabled = true;
            btn.textContent = 'Membuat database & migrasi...';
            try {
              await apiRequest('/api/v1/databases', { method: 'POST', body: { name, environment } });
              showToast(`Database "${name}" siap digunakan (admin / Admin@123456)`, 'success');
              ov.remove();
              render();
            } catch (err) {
              showToast(err.message, 'error');
              btn.disabled = false;
              btn.textContent = 'Buat & Inisialisasi Database';
            }
          };
        };
      }

      body.querySelector('#bk-check-all').onclick = () => {
        body.querySelectorAll('.bk-group-chk').forEach((c) => { c.checked = true; });
      };
      body.querySelector('#bk-uncheck-all').onclick = () => {
        body.querySelectorAll('.bk-group-chk').forEach((c) => { c.checked = false; });
      };
      body.querySelector('#btn-backup-full').onclick = async () => {
        try { await downloadBackup('full', []); } catch (err) { showToast(err.message, 'error'); }
      };
      body.querySelector('#btn-backup-partial').onclick = async () => {
        const picked = Array.from(body.querySelectorAll('.bk-group-chk:checked')).map((c) => c.value);
        if (!picked.length) return showToast('Pilih minimal satu bagian untuk backup', 'warning');
        try { await downloadBackup('partial', picked); } catch (err) { showToast(err.message, 'error'); }
      };

      const fileInput = body.querySelector('#rs-file-input');
      const previewEl = body.querySelector('#rs-preview');
      const resultEl = body.querySelector('#rs-result');
      const runBtn = body.querySelector('#btn-restore-run');

      fileInput.onchange = async (e) => {
        resultEl.style.display = 'none';
        const f = e.target.files?.[0];
        if (!f) {
          loadedSnapshot = null;
          previewEl.style.display = 'none';
          runBtn.disabled = true;
          return;
        }
        try {
          const text = await f.text();
          const parsed = JSON.parse(text);
          if (!parsed || typeof parsed !== 'object' || !parsed.tables) {
            throw new Error('File bukan format backup KaryaONE ERP yang valid.');
          }
          loadedSnapshot = parsed;
          const fileTableNames = Object.keys(parsed.tables);
          const totalRows = fileTableNames.reduce((acc, t) => acc + (Array.isArray(parsed.tables[t]) ? parsed.tables[t].length : 0), 0);

          const matchingGroups = groups.map((g) => {
            const avail = g.tables.filter((t) => Array.isArray(parsed.tables[t]));
            const rowSum = avail.reduce((acc, t) => acc + parsed.tables[t].length, 0);
            return { ...g, availCount: avail.length, rowSum };
          }).filter((g) => g.availCount > 0);

          previewEl.style.display = 'block';
          previewEl.innerHTML = `
            <div style="font-size:12.5px;margin-bottom:8px;">
              <strong>Isi File Backup:</strong> ${escapeHtml(f.name)}<br/>
              Tanggal Export: <strong>${escapeHtml(parsed.exportedAt || '-')}</strong> &bull;
              Mode: <strong>${escapeHtml(parsed.mode || 'full')}</strong> &bull;
              Total: <strong>${fileTableNames.length} tabel / ${totalRows} baris</strong>
            </div>
            <div style="font-size:12px;font-weight:600;margin-bottom:6px;">Pilih bagian yang ingin di-restore:</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px;">
              ${matchingGroups.map((g) => `
                <label style="display:flex;gap:7px;align-items:center;padding:6px 9px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-card);cursor:pointer;font-size:12px;">
                  <input type="checkbox" class="rs-group-chk" value="${escapeHtml(g.id)}" checked />
                  <span><strong>${escapeHtml(g.label)}</strong> (${g.availCount} tabel, ${g.rowSum} baris)</span>
                </label>
              `).join('')}
            </div>
          `;
          runBtn.disabled = false;
        } catch (err) {
          loadedSnapshot = null;
          previewEl.style.display = 'none';
          runBtn.disabled = true;
          showToast(err.message, 'error');
        }
      };

      runBtn.onclick = async () => {
        if (!loadedSnapshot) return;
        const picked = Array.from(body.querySelectorAll('.rs-group-chk:checked')).map((c) => c.value);
        if (!picked.length) return showToast('Pilih minimal satu bagian untuk di-restore', 'warning');
        const strategy = body.querySelector('#rs-strategy').value;
        const labelMode = strategy === 'replace' ? 'REPLACE (HAPUS & GANTI DATA)' : 'MERGE (GABUNG & PERBARUI)';
        const ok = window.confirm(`Jalankan restore ${picked.length} bagian dengan mode ${labelMode}? Pastikan Anda sudah menyimpan backup terbaru sebelum melanjutkan.`);
        if (!ok) return;

        runBtn.disabled = true;
        runBtn.textContent = 'Memproses Restore...';
        try {
          const allSelected = picked.length === body.querySelectorAll('.rs-group-chk').length;
          const res = await apiRequest('/api/v1/system/restore', {
            method: 'POST',
            body: {
              snapshot: loadedSnapshot,
              mode: allSelected ? 'full' : 'partial',
              groups: picked,
              strategy
            }
          });
          const d = res.data || {};
          resultEl.style.display = 'block';
          resultEl.innerHTML = `
            <div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:4px;">${escapeHtml(res.message || 'Restore selesai')}</div>
            <div style="font-size:12px;color:var(--text-secondary);">
              Mode: <strong>${escapeHtml(d.strategy || strategy)}</strong> &bull;
              Tabel: <strong>${(d.restoredTables || []).length}</strong> &bull;
              Baris diproses: <strong>${d.inserted || 0}</strong> &bull;
              Dilewati: <strong>${d.skipped || 0}</strong>
              ${strategy === 'replace' ? ` &bull; Dihapus sebelum restore: <strong>${d.deletedBefore || 0}</strong>` : ''}
            </div>
            ${Array.isArray(d.errors) && d.errors.length ? `<div style="margin-top:6px;font-size:11.5px;color:#b45309;">Catatan: ${d.errors.slice(0, 5).map((x) => escapeHtml(x)).join(' | ')}</div>` : ''}
          `;
          showToast('Restore database selesai', 'success');
        } catch (err) {
          showToast(err.message, 'error');
        } finally {
          runBtn.disabled = false;
          runBtn.textContent = 'Jalankan Restore';
        }
      };
    }
  }

  render();
}
