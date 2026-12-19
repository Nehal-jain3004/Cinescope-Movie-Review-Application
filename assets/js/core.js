// CineScope core: API client, shared state, layout, toasts, movie cards.
const API = 'api/index.php';
let csrf = '';

export const state = { user: null, genres: [], genreMap: {}, watch: new Map() };

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

export async function api(route, { method = 'GET', params = {}, body } = {}) {
  const qs = new URLSearchParams({ r: route });
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, v);
  let res;
  try {
    res = await fetch(`${API}?${qs}`, {
      method, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch { throw new ApiError('Cannot reach the server. Check your connection and try again.', 0); }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  if (!res.ok) throw new ApiError(data?.message || `Request failed (${res.status})`, res.status);
  return data;
}

// ---------- helpers ----------
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const img = (path, size = 'w500') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : '');
export const year = (d) => (d ? String(d).slice(0, 4) : 'TBA');
export const fmtDate = (d, opts = { year: 'numeric', month: 'short', day: 'numeric' }) => (d ? new Date(String(d).replace(' ', 'T') + (String(d).includes('T') ? '' : 'Z')).toLocaleDateString('en-US', opts) : 'TBA');
export const runtime = (m) => (m ? `${Math.floor(m / 60)}h ${m % 60}m` : 'N/A');
export const score = (n) => (n ? Number(n).toFixed(1) : 'NR');
export const initials = (n = '?') => n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
export const debounce = (fn, ms = 350) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
export const setTitle = (t) => { document.title = t ? `${t} - CineScope` : 'CineScope - Discover, Review, Watch'; };

const ICONS = {
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  bookmarkCheck: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/><path d="m9 10 2 2 4-4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  thumbs: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18M17 3v18M3 12h18M3 7.5h4M3 16.5h4M17 7.5h4M17 16.5h4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>', alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  ok: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', shieldOff: '<path d="m2 2 20 20M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01"/>'
};
export const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

export function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === 'success' ? 'ok' : type === 'error' ? 'alert' : 'info', 'lg')}<span>${esc(message)}</span><button aria-label="Dismiss">${icon('x', 'sm')}</button>`;
  el.querySelector('button').onclick = () => el.remove();
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 4200);
}
export const fail = (e) => toast(e?.message || 'Something went wrong', 'error');

export const avatar = (u, cls = '') => u?.avatar
  ? `<img class="avatar ${cls}" src="${esc(u.avatar)}" alt="${esc(u.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;avatar ${cls}&quot;>${esc(initials(u.name))}</span>'">`
  : `<span class="avatar ${cls}">${esc(initials(u?.name))}</span>`;

export const emptyState = (ic, title, msg = '', btn = '') => `<div class="empty"><div class="ico">${icon(ic, 'lg')}</div><h3>${esc(title)}</h3>${msg ? `<p>${esc(msg)}</p>` : ''}${btn}</div>`;
export const errorState = (msg) => `<div class="error-box"><p>${esc(msg || 'Something went wrong.')}</p><button class="btn btn-ghost" data-retry>Try again</button></div>`;
export const skeletonCards = (n = 12) => Array.from({ length: n }, () => '<div><div class="skeleton sk-card"></div><div class="skeleton sk-line"></div><div class="skeleton sk-line s"></div></div>').join('');

export function pager(el, page, total, onChange) {
  if (!total || total <= 1) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="pager"><button class="btn btn-ghost" ${page <= 1 ? 'disabled' : ''} data-p="${page - 1}">${icon('left')}Prev</button><span>Page <b>${page}</b> of ${total}</span><button class="btn btn-ghost" ${page >= total ? 'disabled' : ''} data-p="${page + 1}">Next${icon('right')}</button></div>`;
  el.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) onChange(Number(b.dataset.p)); };
}

// ---------- watchlist ----------
const wlBtnInner = (saved) => icon(saved ? 'bookmarkCheck' : 'bookmark');
export const wlButton = (id) => { const s = state.watch.has(Number(id)); return `<button class="wl-btn ${s ? 'saved' : ''}" data-wl="${id}" aria-label="${s ? 'Remove from watchlist' : 'Add to watchlist'}" title="${s ? 'Remove from watchlist' : 'Add to watchlist'}">${wlBtnInner(s)}</button>`; };

export function nextUrl() { return encodeURIComponent(location.pathname.split('/').pop() + location.search); }
export function goLogin() { location.href = `login.html?next=${nextUrl()}`; }

export async function toggleWatch(id) {
  if (!state.user) { toast('Please log in to use your watchlist', 'info'); setTimeout(goLogin, 900); return; }
  id = Number(id);
  try {
    if (state.watch.has(id)) {
      await api('watchlist/remove', { method: 'POST', body: { movieId: id } });
      state.watch.delete(id); toast('Removed from watchlist', 'success');
    } else {
      const { item } = await api('watchlist/add', { method: 'POST', body: { movieId: id } });
      state.watch.set(id, item); toast(`Added "${item.movieTitle}" to watchlist`, 'success');
    }
    syncWlButtons(id);
    document.dispatchEvent(new CustomEvent('watchchange', { detail: { id } }));
  } catch (e) { fail(e); }
}
export function syncWlButtons(id) {
  const saved = state.watch.has(Number(id));
  $$(`[data-wl="${id}"]`).forEach((b) => {
    b.classList.toggle('saved', saved);
    if (b.classList.contains('wl-btn')) { b.innerHTML = wlBtnInner(saved); b.setAttribute('aria-label', saved ? 'Remove from watchlist' : 'Add to watchlist'); }
    else b.innerHTML = `${wlBtnInner(saved)}${saved ? 'In your watchlist' : 'Add to Watchlist'}`;
    if (!b.classList.contains('wl-btn')) b.className = `btn ${saved ? 'btn-ghost' : 'btn-primary'}`;
  });
}

export function movieCard(m) {
  const genre = state.genreMap[m.genre_ids?.[0]];
  const rating = m.userRating ?? m.vote_average;
  const poster = img(m.poster_path, 'w342');
  return `<article class="mcard"><div class="poster">
    <a href="movie.html?id=${m.id}" aria-label="View details for ${esc(m.title)}">${poster ? `<img src="${poster}" alt="${esc(m.title)} poster" loading="lazy">` : `<div class="noposter">${icon('film', 'lg')}<span>${esc(m.title)}</span></div>`}</a>
    <span class="rate">${icon('star', 'fill')}${score(rating)}</span>${m.userRating != null ? '<span class="community-tag">Community</span>' : ''}${wlButton(m.id)}
  </div>
  <h3 title="${esc(m.title)}">${esc(m.title)}</h3><p class="sub">${esc(year(m.release_date))}${genre ? ' • ' + esc(genre) : ''}</p>
  <a class="btn btn-ghost btn-sm btn-block" href="movie.html?id=${m.id}">${icon('eye', 'sm')}View Details</a></article>`;
}

// ---------- layout ----------
function renderChrome(active) {
  const u = state.user;
  const link = (href, key, label, extra = '') => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}${extra}</a>`;
  const wlCount = state.watch.size ? `<span class="badge-count">${state.watch.size}</span>` : '';
  $('#nav').className = 'nav';
  $('#nav').innerHTML = `<div class="container nav-in">
    <a href="index.html" class="logo"><span class="logo-mark"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M7 4l13 8-13 8z"/></svg></span>Cine<span class="gradient-text">Scope</span></a>
    <nav class="nav-links">${link('index.html', 'home', 'Home')}${link('browse.html', 'browse', 'Browse')}${link('watchlist.html', 'watchlist', 'Watchlist', wlCount)}</nav>
    <div class="nav-search" data-search>${icon('search')}<input class="field" type="search" placeholder="Search movies..." aria-label="Search movies" autocomplete="off"><div class="suggest hidden"></div></div>
    <div class="nav-actions">
      ${u ? `<div class="dropdown on"><button id="acct" aria-label="Account menu">${avatar(u)}</button><div class="dd-menu hidden" id="ddm">
        <div class="dd-head"><b>${esc(u.name)}</b><small>${esc(u.email)}</small></div>
        <a href="dashboard.html">${icon('dash')}Dashboard</a><a href="watchlist.html">${icon('bookmark')}My Watchlist</a><a href="profile.html">${icon('user')}Profile settings</a>
        ${u.role === 'admin' ? `<a href="admin.html">${icon('shield')}Admin panel</a>` : ''}<button class="out" data-logout>${icon('logout')}Log out</button></div></div>`
        : `<div class="nav-auth on"><a class="btn btn-ghost" href="login.html">Log in</a><a class="btn btn-primary" href="register.html">Sign up</a></div>`}
      <button class="burger" id="burger" aria-label="Toggle menu">${icon('menu', 'lg')}</button>
    </div></div>
    <div class="mobile-menu hidden" id="mm"><div class="nav-search" data-search>${icon('search')}<input class="field" type="search" placeholder="Search movies..." aria-label="Search movies" autocomplete="off"><div class="suggest hidden"></div></div>
      <nav><a href="index.html">Home</a><a href="browse.html">Browse</a><a href="watchlist.html">Watchlist${state.watch.size ? ` (${state.watch.size})` : ''}</a>${u ? `<a href="dashboard.html">Dashboard</a><a href="profile.html">Profile</a>${u.role === 'admin' ? '<a href="admin.html">Admin panel</a>' : ''}` : ''}</nav>
      ${u ? `<button class="btn btn-danger btn-block" data-logout>${icon('logout')}Log out</button>` : '<div class="grid2"><a class="btn btn-ghost" href="login.html">Log in</a><a class="btn btn-primary" href="register.html">Sign up</a></div>'}</div>`;
  $('#footer').className = 'footer';
  $('#footer').innerHTML = `<div class="container footer-in">
    <div><div class="logo">Cine<span class="gradient-text">Scope</span></div><p style="margin-top:12px;max-width:300px">Discover great films, share honest reviews and keep track of everything you want to watch.</p></div>
    <div><h4>Explore</h4><ul><li><a href="browse.html">Browse movies</a></li><li><a href="browse.html?sort=user_rating">Top rated by community</a></li><li><a href="watchlist.html">Your watchlist</a></li></ul></div>
    <div><h4>Credits</h4><p>Movie data and images provided by <a class="l" href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>. This product uses the TMDB API but is not endorsed or certified by TMDB.</p></div></div>
    <div class="copy">© ${new Date().getFullYear()} CineScope. All rights reserved.</div>`;

  const onScroll = () => $('#nav').classList.toggle('solid', scrollY > 20 || !$('#mm').classList.contains('hidden'));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('#burger').onclick = () => { $('#mm').classList.toggle('hidden'); onScroll(); };
  if ($('#acct')) {
    $('#acct').onclick = (e) => { e.stopPropagation(); $('#ddm').classList.toggle('hidden'); };
    document.addEventListener('click', () => $('#ddm')?.classList.add('hidden'));
  }
  $$('[data-search]').forEach(bindSearch);
}

function bindSearch(box) {
  const input = $('input', box), list = $('.suggest', box);
  let seq = 0;
  const run = debounce(async () => {
    const q = input.value.trim();
    if (q.length < 2) { list.classList.add('hidden'); return; }
    const mine = ++seq;
    try {
      const d = await api('movies/search', { params: { q } });
      if (mine !== seq) return;
      const items = d.results.slice(0, 6);
      list.innerHTML = (items.length ? items.map((m) => `<a href="movie.html?id=${m.id}">${m.poster_path ? `<img src="${img(m.poster_path, 'w92')}" alt="">` : '<span class="noimg"></span>'}<span><b style="font-size:14px;color:#fff;display:block">${esc(m.title)}</b><small>${esc(year(m.release_date))}</small></span></a>`).join('')
        + `<a class="more" href="browse.html?q=${encodeURIComponent(q)}">See all results for "${esc(q)}"</a>`
        : `<p style="padding:12px 16px;font-size:14px" class="muted">No movies found for "${esc(q)}"</p>`);
      list.classList.remove('hidden');
    } catch { list.classList.add('hidden'); }
  });
  input.addEventListener('input', run);
  input.addEventListener('focus', () => { if (list.innerHTML) list.classList.remove('hidden'); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) location.href = `browse.html?q=${encodeURIComponent(input.value.trim())}`; if (e.key === 'Escape') list.classList.add('hidden'); });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) list.classList.add('hidden'); });
}

let bound = false;
function bindGlobal() {
  if (bound) return; bound = true;
  document.addEventListener('click', async (e) => {
    const wl = e.target.closest('[data-wl]');
    if (wl) { e.preventDefault(); wl.disabled = true; await toggleWatch(wl.dataset.wl); wl.disabled = false; return; }
    if (e.target.closest('[data-logout]')) {
      try { await api('auth/logout', { method: 'POST' }); location.href = 'index.html'; } catch (err) { fail(err); }
    }
  });
}

/** Boots a page: loads session, genres and watchlist, renders navbar/footer. Returns false if redirected. */
export async function init(active, { auth = false, admin = false } = {}) {
  try {
    const me = await api('auth/me');
    csrf = me.csrf; state.user = me.user;
  } catch (e) {
    $('#app').innerHTML = `<div class="container pt-nav">${errorState(e.message)}</div>`;
    $('[data-retry]')?.addEventListener('click', () => location.reload());
    return false;
  }
  if (auth && !state.user) { goLogin(); return false; }
  if (admin && state.user?.role !== 'admin') { location.replace('index.html'); return false; }
  const jobs = [api('movies/genres').then((d) => { state.genres = d.genres; state.genreMap = Object.fromEntries(d.genres.map((g) => [g.id, g.name])); }).catch(() => {})];
  if (state.user) jobs.push(api('watchlist/list').then((d) => d.items.forEach((i) => state.watch.set(i.movieId, i))).catch(() => {}));
  await Promise.all(jobs);
  renderChrome(active); bindGlobal();
  return true;
}

/** Fills a container from a loader with skeleton + retry handling. */
export async function load(el, loader, render, skeleton = '') {
  if (skeleton) el.innerHTML = skeleton;
  try { render(await loader()); }
  catch (e) { el.innerHTML = errorState(e.message); $('[data-retry]', el)?.addEventListener('click', () => load(el, loader, render, skeleton)); }
}
