import { init, api, state, $, esc, img, icon, avatar, fmtDate, emptyState, load, toast, fail, setTitle } from '../core.js';

const stat = (ic, label, value, color = 'var(--brand-l)') => `<div class="card stat"><span style="color:${color}">${icon(ic)}</span><b>${esc(value)}</b><small>${esc(label)}</small></div>`;

(async function main() {
  if (!(await init('dashboard', { auth: true }))) return;
  setTitle('Dashboard');
  const u = state.user;
  $('#app').innerHTML = `<div class="container pt-nav"><div class="card profile-card">${avatar(u, 'lg')}<div class="grow"><h1>${esc(u.name)}</h1>
    <p class="muted" style="font-size:14px">${esc(u.email)} · Member since ${esc(fmtDate(u.createdAt, { month: 'long', year: 'numeric' }))}${u.role === 'admin' ? ' <span class="role admin">Admin</span>' : ''}</p></div><a class="btn btn-ghost" href="profile.html">Edit profile</a></div>
    <div id="dash" style="margin-top:24px"></div></div>`;

  const box = $('#dash');
  const loader = () => api('user/dashboard');
  const draw = (d) => {
    box.innerHTML = `<div class="stats five" style="margin-top:0">${stat('msg', 'Reviews written', d.stats.totalReviews)}${stat('star', 'Average rating given', d.stats.averageRating ?? '–', 'var(--amber)')}${stat('eye', 'Movies watched', d.stats.moviesWatched, 'var(--green)')}${stat('bookmark', 'In watchlist', d.stats.watchlistCount)}${stat('thumbs', 'Likes received', d.stats.totalLikesReceived, 'var(--red-l)')}</div>
    <h2 style="font-size:20px;margin:40px 0 16px">Recently reviewed</h2>
    ${!d.recentReviews.length ? emptyState('msg', "You haven't reviewed anything yet", 'Rate a movie you have seen and it will show up here.', '<a class="btn btn-primary" href="browse.html">Find a movie</a>')
      : `<div class="row">${d.recentReviews.map((r) => `<a href="movie.html?id=${r.movieId}" style="flex-basis:144px">${r.posterPath ? `<img src="${img(r.posterPath, 'w342')}" alt="${esc(r.movieTitle)}" loading="lazy" style="aspect-ratio:2/3;width:100%;object-fit:cover;border-radius:12px;border:1px solid var(--line)">` : `<div class="noposter" style="aspect-ratio:2/3;border-radius:12px">${icon('film', 'lg')}</div>`}<p style="margin-top:8px;font-size:14px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.movieTitle)}</p><small style="color:#fcd34d">★ ${r.rating}/10</small></a>`).join('')}</div>`}
    <h2 style="font-size:20px;margin:40px 0 16px">Review history</h2>
    ${!d.reviews.length ? '<p class="muted" style="font-size:14px">No reviews yet.</p>' : d.reviews.map((r) => `<div class="card hist" data-id="${r.id}"><div class="grow"><a class="t" href="movie.html?id=${r.movieId}">${esc(r.movieTitle)}</a><p style="font-size:14px;font-weight:500;margin-top:2px">${esc(r.reviewTitle)}</p><p class="clamp2">${esc(r.reviewText)}</p><p style="font-size:12px;color:#52525b;margin-top:8px">${esc(fmtDate(r.createdAt))} · ${r.likesCount} like${r.likesCount === 1 ? '' : 's'}</p></div>
      <span class="score">${icon('star', 'fill sm')}${r.rating}</span><div style="display:flex;gap:8px"><a class="btn btn-ghost btn-sm" href="movie.html?id=${r.movieId}#reviews">${icon('pencil', 'sm')}Edit</a><button class="btn btn-danger btn-sm" data-del="${r.id}">${icon('trash', 'sm')}Delete</button></div></div>`).join('')}`;
  };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b || !confirm('Delete this review? This cannot be undone.')) return;
    try { await api('reviews/delete', { method: 'POST', body: { id: Number(b.dataset.del) } }); toast('Review deleted', 'success'); load(box, loader, draw, '<div class="skeleton" style="height:200px"></div>'); } catch (err) { fail(err); }
  });
  load(box, loader, draw, `<div class="stats five">${'<div class="skeleton" style="height:120px"></div>'.repeat(5)}</div>`);
})();
