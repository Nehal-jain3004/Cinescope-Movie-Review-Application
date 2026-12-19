import { init, api, state, $, esc, img, icon, toast, fail, emptyState, setTitle } from '../core.js';

(async function main() {
  if (!(await init('watchlist', { auth: true }))) return;
  setTitle('My Watchlist');
  let tab = 'all';
  $('#app').innerHTML = `<div class="container pt-nav"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">My Watchlist</h1><div class="pills" id="pills"></div><div id="list" style="margin-top:32px"></div></div>`;

  const items = () => [...state.watch.values()].sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)) || b.id - a.id);
  const match = (i, t) => t === 'all' || (t === 'watched' ? i.watched : !i.watched);

  function draw() {
    const all = items();
    $('#pills').innerHTML = [['all', 'All'], ['unwatched', 'To watch'], ['watched', 'Watched']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${l} <small style="opacity:.7">${all.filter((i) => match(i, k)).length}</small></button>`).join('');
    const shown = all.filter((i) => match(i, tab));
    $('#list').innerHTML = !shown.length
      ? emptyState('bookmark', all.length ? 'Nothing here' : 'Your watchlist is empty', all.length ? 'No movies match this filter.' : 'Save movies you want to see and they will appear here.', '<a class="btn btn-primary" href="browse.html">Discover movies</a>')
      : `<div class="grid-movies">${shown.map((i) => `<article class="mcard wl-item"><div class="poster"><a href="movie.html?id=${i.movieId}">${i.posterPath ? `<img class="${i.watched ? 'done' : ''}" src="${img(i.posterPath, 'w342')}" alt="${esc(i.movieTitle)}" loading="lazy">` : `<div class="noposter">${icon('film', 'lg')}</div>`}</a>${i.watched ? `<span class="state">${icon('check', 'sm')}Watched</span>` : ''}</div>
        <h3 title="${esc(i.movieTitle)}">${esc(i.movieTitle)}</h3>
        <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-ghost btn-sm" style="flex:1" data-w="${i.movieId}">${i.watched ? 'Unwatch' : 'Watched'}</button><button class="btn btn-danger btn-sm" data-rm="${i.movieId}" aria-label="Remove ${esc(i.movieTitle)}">${icon('trash', 'sm')}</button></div></article>`).join('')}</div>`;
  }
  draw();

  $('#app').addEventListener('click', async (e) => {
    const t = e.target.closest('[data-tab]'), w = e.target.closest('[data-w]'), rm = e.target.closest('[data-rm]');
    try {
      if (t) { tab = t.dataset.tab; draw(); }
      else if (w) {
        const id = Number(w.dataset.w), cur = state.watch.get(id);
        const d = await api('watchlist/watched', { method: 'POST', body: { movieId: id, watched: !cur.watched } });
        state.watch.set(id, d.item); toast(d.item.watched ? 'Marked as watched' : 'Marked as unwatched', 'success'); draw();
      } else if (rm) {
        const id = Number(rm.dataset.rm);
        await api('watchlist/remove', { method: 'POST', body: { movieId: id } }); state.watch.delete(id); toast('Removed from watchlist', 'success'); draw();
      }
    } catch (err) { fail(err); }
  });
})();
