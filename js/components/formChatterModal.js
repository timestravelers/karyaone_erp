import { apiRequest } from '../api.js';
import { showToast } from './toast.js';
import { escapeHtml, renderAutocompleteField, initAutocompletes, iconHtml } from '../utils.js';


const WORKFLOW_MODELS = new Set([
  'surat_jalan', 'workshop_work_orders', 'purchase_requisitions',
  'purchase_orders', 'sales_orders', 'rfqs', 'tool_borrowings', 'project_milestones'
]);

export function openCancelFormModal({ title = 'Batalkan Dokumen', onConfirm }) {
  const existing = document.getElementById('wf-cancel-modal');
  if (existing) existing.remove();
  const ov = document.createElement('div');
  ov.id = 'wf-cancel-modal';
  ov.className = 'modal-overlay';
  ov.style.zIndex = '1100';
  ov.innerHTML = `
    <div class="modal-card" style="width:min(440px,94vw);padding:18px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:15px;color:var(--danger);">${escapeHtml(title)}</strong>
        <button type="button" class="btn btn-sm wfc-close">Tutup</button>
      </div>
      <form class="wfc-form" style="display:flex;flex-direction:column;gap:10px;">
        <div>
          <label style="font-size:12px;font-weight:600;display:block;margin-bottom:4px;">Alasan Pembatalan *</label>
          <textarea class="inline-input wfc-reason" rows="3" placeholder="Tuliskan alasan pembatalan dokumen..." required></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-sm wfc-close">Batal</button>
          <button type="submit" class="btn btn-sm btn-danger">Konfirmasi Cancel</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(ov);
  ov.querySelectorAll('.wfc-close').forEach((b) => (b.onclick = () => ov.remove()));
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.querySelector('.wfc-form').onsubmit = async (e) => {
    e.preventDefault();
    const reason = ov.querySelector('.wfc-reason').value.trim();
    if (!reason) return showToast('Alasan pembatalan wajib diisi', 'error');
    await onConfirm(reason);
    ov.remove();
  };
}

export async function openFormChatterModal({
  title = 'Record Form',
  model = 'record',
  row = {},
  columns = [],
  onSaveRow = null,
  onWorkflowUpdated = null
}) {
  const existing = document.getElementById('odoo-form-modal-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'odoo-form-modal-overlay';
  overlay.className = 'modal-overlay';

  const statusVal = row.status || row.state || row.stage || row.approval_status || '';
  const recordId = String(row.id || row.code || row.number || 'new');

  overlay.innerHTML = `
    <div class="modal-card" style="width:min(1060px,96vw);max-height:90vh;">
      <div style="padding:12px 18px;border-bottom:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;background:var(--bg-muted);">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <strong style="font-size:15px;">${escapeHtml(title)}</strong>
          ${statusVal ? `<span class="badge badge-info">${escapeHtml(statusVal)}</span>` : ''}
          <span style="font-size:11.5px;color:var(--text-muted);">#${escapeHtml(recordId.slice(0, 12))}</span>
        </div>
        <button class="btn btn-sm ofm-close">${iconHtml('cancel', 13)} Tutup</button>
      </div>
      ${WORKFLOW_MODELS.has(model) && row.id ? `<div class="ofm-wf-bar" style="padding:10px 18px;border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--bg-surface);"></div>` : ''}
      <div class="ofm-body-grid">
        <div style="padding:16px 18px;overflow-y:auto;border-right:1px solid var(--border-color);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13px;color:var(--text-secondary);">${iconHtml('form', 14)} Form View</span>
            ${onSaveRow ? `<button class="btn btn-primary btn-sm ofm-save">${iconHtml('save', 14)} Simpan Perubahan</button>` : ''}
          </div>
          <div class="ofm-fields">
            ${columns.map((c) => {
              const val = row[c.key] !== undefined && row[c.key] !== null ? row[c.key] : '';
              const disabled = c.editable === false || !onSaveRow ? 'disabled' : '';
              if ((c.type === 'select' || c.type === 'autocomplete') && Array.isArray(c.options)) {
                return `
                  <div style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
                    <span style="color:var(--text-secondary);font-weight:600;">${escapeHtml(c.label)}</span>
                    ${renderAutocompleteField({
                      key: c.key,
                      value: val,
                      options: c.options,
                      placeholder: `Ketik ${c.label}...`,
                      inputClass: 'ofm-input',
                      disabled: Boolean(disabled)
                    })}
                  </div>
                `;
              }
              return `
                <label style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
                  <span style="color:var(--text-secondary);font-weight:600;">${escapeHtml(c.label)}</span>
                  <input class="ofm-input" data-key="${escapeHtml(c.key)}" type="${c.type === 'number' ? 'number' : 'text'}" value="${escapeHtml(val)}" ${disabled} style="padding:6px 8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);" />
                </label>
              `;
            }).join('')}
          </div>
        </div>
        <div style="padding:14px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:12px;background:var(--bg-surface-2);">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary ofm-tab-btn" data-ctab="notes">${iconHtml('crm', 13)} Chatter</button>
            <button class="btn btn-sm ofm-tab-btn" data-ctab="activity">${iconHtml('calendar', 13)} Schedule Activity</button>
            <button class="btn btn-sm ofm-tab-btn" data-ctab="history">${iconHtml('clock', 13)} History</button>
          </div>
          <div class="ofm-chatter-compose">
            <textarea class="ofm-note-text" rows="2" placeholder="Tulis pesan atau catatan internal... (gunakan @username untuk mention)" style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);font-size:12.5px;"></textarea>
            <div style="display:flex;gap:6px;margin-top:6px;">
              <button class="btn btn-primary btn-sm ofm-send-msg">Kirim Pesan</button>
              <button class="btn btn-sm ofm-send-note">${iconHtml('edit', 13)} Internal Note</button>
            </div>
          </div>
          <div class="ofm-activity-compose" style="display:none;background:var(--bg-surface);padding:10px;border-radius:8px;border:1px solid var(--border-color);">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
              <select class="ofm-act-type" style="padding:5px;border-radius:5px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);">
                <option value="To Do">To Do</option>
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Email">Email</option>
                <option value="Reminder">Reminder</option>
              </select>
              <input type="date" class="ofm-act-date" value="${new Date().toISOString().slice(0, 10)}" style="padding:5px;border-radius:5px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);" />
            </div>
            <input type="text" class="ofm-act-summary" placeholder="Ringkasan aktivitas..." style="width:100%;padding:6px;border-radius:5px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-primary);margin-bottom:6px;" />
            <button class="btn btn-primary btn-sm ofm-add-act">Jadwalkan Aktivitas</button>
          </div>
          <div class="ofm-chatter-feed" style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
            <span style="color:var(--text-muted);">Memuat chatter...</span>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  initAutocompletes(overlay);
  overlay.querySelector('.ofm-close').onclick = () => overlay.remove();
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

  let activeTab = 'notes';
  let chatterData = { messages: [], activities: [], history: [] };

  async function loadChatter() {
    try {
      const res = await apiRequest(`/api/v1/chatter/${encodeURIComponent(model)}/${encodeURIComponent(recordId)}`);
      chatterData = res.data || { messages: [], activities: [], history: [] };
      renderFeed();
    } catch (_) {
      overlay.querySelector('.ofm-chatter-feed').innerHTML = '<span style="color:var(--text-muted);">Chatter belum tersedia untuk record ini.</span>';
    }
  }

  function renderFeed() {
    const feed = overlay.querySelector('.ofm-chatter-feed');
    if (activeTab === 'history') {
      const hist = chatterData.history || [];
      feed.innerHTML = hist.length ? hist.map((h) => `
        <div style="background:var(--bg-surface);padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);">
          <div><strong>${escapeHtml(h.actor_username || 'system')}</strong> — <span class="badge">${escapeHtml(h.action)}</span></div>
          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(h.created_at || '')}</div>
        </div>
      `).join('') : '<span style="color:var(--text-muted);">Belum ada riwayat perubahan.</span>';
      return;
    }

    const actsHtml = (chatterData.activities || []).map((a) => `
      <div style="background:var(--bg-surface);padding:8px 10px;border-radius:6px;border-left:3px solid ${a.status === 'done' ? 'var(--success)' : 'var(--warning)'};border-top:1px solid var(--border-color);border-right:1px solid var(--border-color);border-bottom:1px solid var(--border-color);display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div><strong>[${escapeHtml(a.activity_type)}]</strong> ${escapeHtml(a.summary)}</div>
          <div style="font-size:11px;color:var(--text-muted);">Deadline: ${escapeHtml(a.due_date || '-')} • Status: ${escapeHtml(a.status)}</div>
        </div>
        ${a.status !== 'done' ? `<button class="btn btn-sm btn-success ofm-done-act" data-aid="${escapeHtml(a.id)}">${iconHtml('check', 13)} Selesai</button>` : '<span class="badge badge-success">Done</span>'}
      </div>
    `).join('');

    const msgsHtml = (chatterData.messages || []).map((m) => `
      <div style="background:${m.message_type === 'note' ? 'rgba(250, 204, 21, 0.16)' : 'var(--bg-surface)'};color:var(--text-primary);padding:8px 10px;border-radius:6px;border:1px solid var(--border-color);">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:2px;">
          <strong>${escapeHtml(m.author_name || 'User')} (${m.message_type === 'note' ? 'Internal Note' : 'Message'})</strong>
          <span>${escapeHtml(m.created_at || '')}</span>
        </div>
        <div>${escapeHtml(m.body)}</div>
      </div>
    `).join('');

    feed.innerHTML = (actsHtml + msgsHtml) || '<span style="color:var(--text-muted);">Belum ada catatan atau aktivitas.</span>';
    feed.querySelectorAll('.ofm-done-act').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await apiRequest(`/api/v1/chatter/activities/${encodeURIComponent(btn.dataset.aid)}/done`, { method: 'PATCH', body: {} });
          showToast('Aktivitas selesai', 'success');
        
  function renderWorkflowBar() {
    const bar = overlay.querySelector('.ofm-wf-bar');
    if (!bar) return;
    const cur = String(row.status || 'Draft');
    const stages = ['Draft', 'Ready', 'Done', 'Pending to Approve', 'Approved'];
    let actionBtns = '';
    if (['Draft', 'Open', 'Planned', 'New'].includes(cur)) {
      actionBtns += `<button type="button" class="btn btn-primary btn-sm ofm-wf-btn" data-act="mark_todo">Mark as To Do</button>`;
    } else if (['Ready', 'In Progress', 'In Transit', 'Delivered', 'Confirmed', 'Issued', 'Submitted'].includes(cur)) {
      actionBtns += `<button type="button" class="btn btn-primary btn-sm ofm-wf-btn" data-act="done">Done</button>`;
    } else if (cur === 'Done') {
      actionBtns += `<button type="button" class="btn btn-primary btn-sm ofm-wf-btn" data-act="pending_approve">Pending to Approve</button>`;
    } else if (cur === 'Pending to Approve') {
      actionBtns += `<button type="button" class="btn btn-success btn-sm ofm-wf-btn" data-act="approve">Approved</button>`;
    }
    if (!['Approved', 'Cancelled'].includes(cur)) {
      actionBtns += `<button type="button" class="btn btn-danger btn-sm ofm-wf-cancel">Cancel</button>`;
    }

    bar.innerHTML = `
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">${actionBtns}</div>
      <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;">
        ${stages.map((st) => {
          const active = cur === st;
          return `<span class="badge" style="padding:4px 9px;font-size:11.5px;${active ? 'background:var(--accent);color:#fff;' : 'background:var(--bg-muted);color:var(--text-muted);'}">${escapeHtml(st)}</span>`;
        }).join('<span style="color:var(--text-muted);font-size:11px;">&rarr;</span>')}
        ${cur === 'Cancelled' ? `<span class="badge badge-danger" style="padding:4px 9px;font-size:11.5px;">Cancelled</span>` : ''}
      </div>
    `;

    bar.querySelectorAll('.ofm-wf-btn').forEach((b) => {
      b.onclick = async () => {
        try {
          const res = await apiRequest('/api/v1/workflows/transition', {
            method: 'POST',
            body: { entity: model, id: row.id, action: b.dataset.act }
          });
          row.status = res.data.status;
          const badge = overlay.querySelector('.badge-info');
          if (badge) badge.textContent = row.status;
          const stInp = overlay.querySelector('[data-key="status"]');
          if (stInp) stInp.value = row.status;
          showToast(`Status diperbarui: ${row.status}`, 'success');
          renderWorkflowBar();
          await loadChatter();
          if (onWorkflowUpdated) await onWorkflowUpdated();
        } catch (err) { showToast(err.message, 'error'); }
      };
    });

    const cancelBtn = bar.querySelector('.ofm-wf-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = () => openCancelFormModal({
        title: `Batalkan ${title}`,
        onConfirm: async (reason) => {
          const res = await apiRequest('/api/v1/workflows/transition', {
            method: 'POST',
            body: { entity: model, id: row.id, action: 'cancel', cancel_reason: reason }
          });
          row.status = res.data.status;
          const badge = overlay.querySelector('.badge-info');
          if (badge) badge.textContent = row.status;
          const stInp = overlay.querySelector('[data-key="status"]');
          if (stInp) stInp.value = row.status;
          showToast('Dokumen dibatalkan (Cancelled)', 'success');
          renderWorkflowBar();
          await loadChatter();
          if (onWorkflowUpdated) await onWorkflowUpdated();
        }
      });
    }
  }
  renderWorkflowBar();

  loadChatter();
        } catch (err) {
          showToast(err.message, 'error');
        }
      };
    });
  }

  overlay.querySelectorAll('.ofm-tab-btn').forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.ctab;
      overlay.querySelectorAll('.ofm-tab-btn').forEach((b) => b.classList.remove('btn-primary'));
      btn.classList.add('btn-primary');
      overlay.querySelector('.ofm-chatter-compose').style.display = activeTab === 'notes' ? 'block' : 'none';
      overlay.querySelector('.ofm-activity-compose').style.display = activeTab === 'activity' ? 'block' : 'none';
      renderFeed();
    };
  });

  async function postMsg(type) {
    const txt = overlay.querySelector('.ofm-note-text');
    if (!txt.value.trim()) return;
    try {
      await apiRequest(`/api/v1/chatter/${encodeURIComponent(model)}/${encodeURIComponent(recordId)}/messages`, {
        method: 'POST',
        body: { body: txt.value.trim(), message_type: type }
      });
      txt.value = '';
      loadChatter();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  overlay.querySelector('.ofm-send-msg').onclick = () => postMsg('comment');
  overlay.querySelector('.ofm-send-note').onclick = () => postMsg('note');

  overlay.querySelector('.ofm-add-act').onclick = async () => {
    const summary = overlay.querySelector('.ofm-act-summary').value.trim();
    if (!summary) return showToast('Ringkasan aktivitas wajib diisi', 'error');
    try {
      await apiRequest(`/api/v1/chatter/${encodeURIComponent(model)}/${encodeURIComponent(recordId)}/activities`, {
        method: 'POST',
        body: {
          activity_type: overlay.querySelector('.ofm-act-type').value,
          due_date: overlay.querySelector('.ofm-act-date').value,
          summary
        }
      });
      overlay.querySelector('.ofm-act-summary').value = '';
      showToast('Aktivitas dijadwalkan', 'success');
      loadChatter();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (onSaveRow) {
    overlay.querySelector('.ofm-save').onclick = async () => {
      const payload = {};
      overlay.querySelectorAll('.ofm-input').forEach((el) => {
        if (!el.disabled) {
          payload[el.dataset.key] = el.type === 'number' && el.value !== '' ? Number(el.value) : el.value;
        }
      });
      try {
        await onSaveRow(row, payload);
        showToast('Perubahan disimpan', 'success');
        overlay.remove();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  loadChatter();
}
