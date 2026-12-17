import { renderDevFooterHtml, bindDevFooter } from '../integrity.js';
import { apiRequest, setToken, resetAllDemoData } from '../api.js';
import { showToast } from '../components/toast.js';

export function renderLoginPage(container, onSuccess) {
  container.innerHTML = `
    <div class="login-wrapper">
      <div class="login-card">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px;">
          <img src="./assets/karyaone-logo.jpg" alt="KaryaOne ERP" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid var(--border-color);" />
          <div>
            <h2 style="margin:0;font-size:18px;">KaryaOne ERP</h2>
            <p style="margin:0;color:var(--text-secondary);font-size:12px;">Business Operations Suite &bull; <strong>Mode Demo</strong></p>
          </div>
        </div>
        <div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--bg-muted,#f1f5f9);border:1px solid var(--border-color);font-size:11.5px;color:var(--text-secondary);line-height:1.45;">
          Demo interaktif berjalan langsung di browser Anda (<code>localStorage</code>) tanpa server. Bebas coba semua menu dan alur.
        </div>
        <form id="login-form" style="margin-top:14px;">
          <div class="form-group">
            <label for="login-username">Username atau Email</label>
            <input type="text" id="login-username" autocomplete="username" value="admin" required />
          </div>
          <div class="form-group">
            <label for="login-password">Password</label>
            <input type="password" id="login-password" autocomplete="current-password" value="demo" required />
          </div>
          <button type="submit" id="login-submit" class="btn btn-primary" style="width:100%;justify-content:center;margin-top:8px;padding:9px 14px;">
            Masuk ke Demo
          </button>
        </form>
        <div style="margin-top:12px;padding:10px;border-radius:8px;border:1px solid var(--border-color);font-size:12px;color:var(--text-secondary);display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <span>Coba Role:</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-sm" id="fill-admin">Admin</button>
              <button type="button" class="btn btn-sm" id="fill-proc">Procurement</button>
              <button type="button" class="btn btn-sm" id="fill-viewer">Read Only</button>
            </div>
          </div>
          <button type="button" class="btn btn-sm" id="btn-reset-demo" style="width:100%;justify-content:center;">Reset Data Demo ke Awal</button>
        </div>
      </div>
      ${renderDevFooterHtml()}
    </div>
  `;

  bindDevFooter(container);

  container.querySelector('#fill-admin').onclick = () => {
    container.querySelector('#login-username').value = 'admin';
    container.querySelector('#login-password').value = 'demo';
  };
  container.querySelector('#fill-proc').onclick = () => {
    container.querySelector('#login-username').value = 'procurement';
    container.querySelector('#login-password').value = 'demo';
  };
  container.querySelector('#fill-viewer').onclick = () => {
    container.querySelector('#login-username').value = 'viewer';
    container.querySelector('#login-password').value = 'demo';
  };
  container.querySelector('#btn-reset-demo').onclick = () => {
    resetAllDemoData();
    showToast('Data demo berhasil direset ke kondisi awal', 'success');
  };

  container.querySelector('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#login-submit');
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    try {
      const username = container.querySelector('#login-username').value.trim();
      const password = container.querySelector('#login-password').value;
      const res = await apiRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { username, password }
      });
      setToken(res.data.token);
      showToast(`Selamat datang, ${res.data.user.fullName} (Mode Demo)`, 'success');
      onSuccess(res.data.user);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Masuk ke Demo';
    }
  });
}
