import { init, api, state, $, esc, avatar, toast, fail, setTitle } from '../core.js';

(async function main() {
  if (!(await init('profile', { auth: true }))) return;
  setTitle('Profile settings');
  const u = state.user;
  $('#app').innerHTML = `<div class="container narrow pt-nav"><h1 style="font-size:32px;font-weight:800">Profile settings</h1>
  <form id="info" class="card form-card" style="margin-top:24px" novalidate><div style="display:flex;align-items:center;gap:16px"><span id="pv">${avatar(u, 'lg')}</span><div><b style="color:#fff">${esc(u.email)}</b><p class="muted" style="font-size:12px">Email cannot be changed</p></div></div>
    <div><label class="label" for="pn">Full name</label><input id="pn" class="field" minlength="2" maxlength="60" value="${esc(u.name)}"></div>
    <div><label class="label" for="pa">Avatar image URL (optional)</label><input id="pa" type="url" class="field" placeholder="https://..." value="${esc(u.avatar)}"></div>
    <div class="actions"><button class="btn btn-primary" type="submit">Save changes</button></div></form>
  <form id="pw" class="card form-card" style="margin-top:24px" novalidate><h3>Change password</h3>
    <div><label class="label" for="cp">Current password</label><input id="cp" type="password" class="field" autocomplete="current-password"></div>
    <div><label class="label" for="np">New password</label><input id="np" type="password" class="field" autocomplete="new-password"></div>
    <div><label class="label" for="cf">Confirm new password</label><input id="cf" type="password" class="field" autocomplete="new-password"></div>
    <div class="actions"><button class="btn btn-ghost" type="submit">Update password</button></div></form></div>`;
  $('#pa').oninput = () => { $('#pv').innerHTML = avatar({ name: $('#pn').value || u.name, avatar: $('#pa').value.trim() }, 'lg'); };

  $('#info').onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('button', e.target); btn.disabled = true;
    try { const d = await api('auth/profile', { method: 'POST', body: { name: $('#pn').value.trim(), avatar: $('#pa').value.trim() } }); state.user = d.user; toast('Profile updated', 'success'); }
    catch (err) { fail(err); } finally { btn.disabled = false; }
  };
  $('#pw').onsubmit = async (e) => {
    e.preventDefault();
    if ($('#np').value !== $('#cf').value) return toast('New passwords do not match', 'error');
    if ($('#np').value.length < 8) return toast('New password must be at least 8 characters', 'error');
    const btn = $('button', e.target); btn.disabled = true;
    try { await api('auth/profile', { method: 'POST', body: { currentPassword: $('#cp').value, newPassword: $('#np').value } }); toast('Password changed', 'success'); e.target.reset(); }
    catch (err) { fail(err); } finally { btn.disabled = false; }
  };
})();
