import { init, api, state, $, esc, icon, toast, fail } from '../core.js';

const safeNext = () => {
  const n = new URLSearchParams(location.search).get('next') || '';
  return /^[a-z0-9_-]+\.html(\?[^#]*)?$/i.test(n) ? n : 'index.html';
};
const shell = (title, sub, inner, alt) => `<div class="auth"><div class="card"><div class="top"><span class="logo-mark"><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M7 4l13 8-13 8z"/></svg></span><h1>${title}</h1><p>${sub}</p></div>${inner}<p class="alt">${alt}</p></div></div>`;
const busy = (btn, on, label) => { btn.disabled = on; btn.innerHTML = on ? '<span class="spinner"></span>' : label; };

(async function main() {
  const isLogin = location.pathname.endsWith('login.html');
  if (!(await init(isLogin ? 'login' : 'register'))) return;
  const next = safeNext();
  if (state.user) { location.replace(next); return; }
  const nq = location.search.includes('next=') ? `?next=${encodeURIComponent(new URLSearchParams(location.search).get('next'))}` : '';

  if (isLogin) {
    $('#app').innerHTML = shell('Welcome back', 'Log in to review movies and manage your watchlist.',
      `<form id="f" novalidate><div class="form-row"><label class="label" for="em">Email</label><input id="em" type="email" class="field" autocomplete="email" required></div>
      <div class="form-row"><label class="label" for="pw">Password</label><input id="pw" type="password" class="field" autocomplete="current-password" required></div>
      <button class="btn btn-primary btn-block" type="submit">Log in</button></form>`,
      `New to CineScope? <a href="register.html${nq}">Create an account</a>`);
    $('#f').onsubmit = async (e) => {
      e.preventDefault();
      const email = $('#em').value.trim(), password = $('#pw').value;
      if (!email || !password) return toast('Enter your email and password', 'error');
      const btn = $('button', e.target); busy(btn, true);
      try { const d = await api('auth/login', { method: 'POST', body: { email, password } }); toast(`Welcome back, ${d.user.name.split(' ')[0]}!`, 'success'); setTimeout(() => location.replace(next), 400); }
      catch (err) { fail(err); busy(btn, false, 'Log in'); }
    };
  } else {
    $('#app').innerHTML = shell('Join CineScope', 'Create an account to review movies and build your watchlist.',
      `<form id="f" novalidate><div class="form-row"><label class="label" for="n">Full name</label><input id="n" class="field" autocomplete="name" required></div>
      <div class="form-row"><label class="label" for="em">Email</label><input id="em" type="email" class="field" autocomplete="email" required></div>
      <div class="form-row"><label class="label" for="pw">Password</label><input id="pw" type="password" class="field" autocomplete="new-password" placeholder="At least 8 characters" required></div>
      <div class="form-row"><label class="label" for="cp">Confirm password</label><input id="cp" type="password" class="field" autocomplete="new-password" required></div>
      <button class="btn btn-primary btn-block" type="submit">Create account</button></form>`,
      `Already have an account? <a href="login.html${nq}">Log in</a>`);
    $('#f').onsubmit = async (e) => {
      e.preventDefault();
      const body = { name: $('#n').value.trim(), email: $('#em').value.trim(), password: $('#pw').value, confirmPassword: $('#cp').value };
      if (body.name.length < 2) return toast('Please enter your full name', 'error');
      if (!/^\S+@\S+\.\S+$/.test(body.email)) return toast('Enter a valid email address', 'error');
      if (body.password.length < 8) return toast('Password must be at least 8 characters', 'error');
      if (body.password !== body.confirmPassword) return toast('Passwords do not match', 'error');
      const btn = $('button', e.target); busy(btn, true);
      try { await api('auth/register', { method: 'POST', body }); toast('Account created. Welcome to CineScope!', 'success'); setTimeout(() => location.replace(next), 500); }
      catch (err) { fail(err); busy(btn, false, 'Create account'); }
    };
  }
})();
