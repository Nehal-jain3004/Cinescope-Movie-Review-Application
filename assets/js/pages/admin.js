import { init, api, state, $, esc, icon, avatar, fmtDate, emptyState, errorState, pager, debounce, toast, fail, setTitle } from '../core.js';

const stat = (ic, label, value, color) => `<div class="card stat"><span style="color:${color}">${icon(ic)}</span><b>${esc(value)}</b><small>${esc(label)}</small></div>`;
const searchBox = (ph) => `<div class="search-box">${icon('search', 'sm')}<input class="field" id="s" placeholder="${ph}"></div>`;

(async function main() {
  if (!(await init('admin', { admin: true }))) return;
  setTitle('Admin');
  $('#app').innerHTML = `<div class="container pt-nav"><h1 style="font-size:32px;font-weight:800">Admin dashboard</h1>
    <div class="tabs" id="tabs"><button data-t="overview" class="on">Overview</button><button data-t="users">Users</button><button data-t="reviews">Review moderation</button></div><div id="panel"></div></div>`;
  const panel = $('#panel');
  const tabs = { overview, users, reviews };
  $('#tabs').onclick = (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    $('#tabs .on').classList.remove('on'); b.classList.add('on'); tabs[b.dataset.t]();
  };

  async function overview() {
    panel.innerHTML = '<div class="skeleton" style="height:130px"></div>';
    try {
      const d = await api('admin/stats');
      panel.innerHTML = `<div class="stats three" style="margin-top:0">${stat('users', 'Registered users', d.users, 'var(--brand-l)')}${stat('msg', 'Total reviews', d.reviews, 'var(--amber)')}${stat('film', 'Movies reviewed', d.moviesReviewed, 'var(--red-l)')}</div>
      <h3 style="font-size:18px;margin:32px 0 12px">Newest members</h3><div class="card simple-list">${d.recentUsers.map((u) => `<div>${avatar(u)}<div class="uc" style="flex:1;min-width:0"><div><b>${esc(u.name)}</b><small>${esc(u.email)}</small></div></div><small class="muted">${esc(fmtDate(u.createdAt))}</small></div>`).join('')}</div>`;
    } catch (e) { panel.innerHTML = errorState(e.message); $('[data-retry]', panel).onclick = overview; }
  }

  function users() {
    let page = 1, search = '';
    panel.innerHTML = `${searchBox('Search name or email...')}<div class="card table-wrap" id="tbl"></div><div id="pg"></div>`;
    const draw = async () => {
      const tbl = $('#tbl'); tbl.innerHTML = '<div class="skeleton" style="height:160px"></div>';
      try {
        const d = await api('admin/users', { params: { search, page } });
        tbl.innerHTML = !d.users.length ? emptyState('users', 'No users found') : `<table><thead><tr><th>User</th><th>Role</th><th>Reviews</th><th>Joined</th><th style="text-align:right">Actions</th></tr></thead><tbody>${d.users.map((u) => `<tr><td><div class="uc">${avatar(u)}<div><b>${esc(u.name)}</b><small>${esc(u.email)}</small></div></div></td><td><span class="role ${u.role}">${u.role}</span></td><td>${u.reviewCount}</td><td class="muted">${esc(fmtDate(u.createdAt))}</td>
          <td><div class="row-actions">${u.id !== state.user.id ? `<button class="btn btn-ghost btn-sm" data-role="${u.id}" data-to="${u.role === 'admin' ? 'user' : 'admin'}">${icon(u.role === 'admin' ? 'shieldOff' : 'shield', 'sm')}${u.role === 'admin' ? 'Demote' : 'Make admin'}</button><button class="btn btn-danger btn-sm" data-deluser="${u.id}" data-name="${esc(u.name)}" aria-label="Delete ${esc(u.name)}">${icon('trash', 'sm')}</button>` : '<small class="muted">You</small>'}</div></td></tr>`).join('')}</tbody></table>`;
        pager($('#pg'), page, d.totalPages, (p) => { page = p; draw(); });
      } catch (e) { tbl.innerHTML = errorState(e.message); $('[data-retry]', tbl).onclick = draw; }
    };
    $('#s').oninput = debounce((e) => { search = e.target.value.trim(); page = 1; draw(); });
    $('#tbl').onclick = async (e) => {
      const r = e.target.closest('[data-role]'), d = e.target.closest('[data-deluser]');
      try {
        if (r) { await api('admin/role', { method: 'POST', body: { id: Number(r.dataset.role), role: r.dataset.to } }); toast('Role updated', 'success'); draw(); }
        else if (d && confirm(`Delete ${d.dataset.name} and all their reviews and watchlist?`)) { await api('admin/delete-user', { method: 'POST', body: { id: Number(d.dataset.deluser) } }); toast('User deleted', 'success'); draw(); }
      } catch (err) { fail(err); }
    };
    draw();
  }

  function reviews() {
    let page = 1, search = '';
    panel.innerHTML = `${searchBox('Search reviews or movies...')}<div id="rl" style="margin-top:16px"></div><div id="pg"></div>`;
    const draw = async () => {
      const box = $('#rl'); box.innerHTML = '<div class="skeleton" style="height:120px"></div>';
      try {
        const d = await api('admin/reviews', { params: { search, page } });
        box.innerHTML = !d.reviews.length ? emptyState('msg', 'No reviews found') : d.reviews.map((r) => `<div class="card hist">${avatar(r.user)}<div class="grow"><p style="font-size:14px"><b style="color:#fff">${esc(r.user.name)}</b> on <a href="movie.html?id=${r.movieId}" style="color:var(--brand-l)">${esc(r.movieTitle)}</a> · <span style="color:#fcd34d">${r.rating}/10</span></p><p style="font-size:14px;font-weight:500;margin-top:4px">${esc(r.reviewTitle)}</p><p class="clamp2" style="-webkit-line-clamp:3">${esc(r.reviewText)}</p><p style="font-size:12px;color:#52525b;margin-top:4px">${esc(fmtDate(r.createdAt))}</p></div><button class="btn btn-danger btn-sm" data-delrev="${r.id}" data-user="${esc(r.user.name)}">${icon('trash', 'sm')}Delete</button></div>`).join('');
        pager($('#pg'), page, d.totalPages, (p) => { page = p; draw(); });
      } catch (e) { box.innerHTML = errorState(e.message); $('[data-retry]', box).onclick = draw; }
    };
    $('#s').oninput = debounce((e) => { search = e.target.value.trim(); page = 1; draw(); });
    $('#rl').onclick = async (e) => {
      const b = e.target.closest('[data-delrev]'); if (!b || !confirm(`Delete this review by ${b.dataset.user}?`)) return;
      try { await api('admin/delete-review', { method: 'POST', body: { id: Number(b.dataset.delrev) } }); toast('Review removed', 'success'); draw(); } catch (err) { fail(err); }
    };
    draw();
  }

  overview();
})();
