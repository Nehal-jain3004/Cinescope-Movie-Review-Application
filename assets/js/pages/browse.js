import { init, api, state, $, esc, icon, movieCard, skeletonCards, emptyState, pager, load, setTitle } from '../core.js';

(async function main() {
  if (!(await init('browse'))) return;
  const sp = new URLSearchParams(location.search);
  const f = { q: sp.get('q') || '', genre: sp.get('genre') || '', year: sp.get('year') || '', minRating: sp.get('minRating') || '', sort: sp.get('sort') || 'popularity', page: Math.max(1, parseInt(sp.get('page'), 10) || 1) };
  const genreName = state.genres.find((g) => String(g.id) === f.genre)?.name;
  const heading = f.q ? `Results for "${f.q}"` : f.sort === 'user_rating' ? 'Top Rated by CineScope Users' : genreName ? `${genreName} Movies` : 'Browse Movies';
  setTitle(f.q ? `Search: ${f.q}` : 'Browse');

  const go = (patch) => {
    const n = { ...f, page: '', ...patch }, p = new URLSearchParams();
    for (const [k, v] of Object.entries(n)) if (v && !(k === 'sort' && v === 'popularity') && !(k === 'page' && v === 1)) p.set(k, v);
    location.search = p.toString();
  };
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 60 }, (_, i) => thisYear + 1 - i);
  const sel = (v, cur) => (String(v) === String(cur) ? 'selected' : '');
  const active = f.q || f.genre || f.year || f.minRating || f.sort !== 'popularity';

  $('#app').innerHTML = `<div class="container pt-nav"><h1 style="font-size:clamp(28px,4vw,40px);font-weight:800">${esc(heading)}</h1>
  <div class="card filters mt"><div class="head">${icon('search', 'sm')}Filters${active ? '<a href="browse.html" id="clear">Clear all</a>' : ''}</div>
    <label>Genre<select class="field" id="f-genre"><option value="">All genres</option>${state.genres.map((g) => `<option value="${g.id}" ${sel(g.id, f.genre)}>${esc(g.name)}</option>`).join('')}</select></label>
    <label>Release year<select class="field" id="f-year"><option value="">Any year</option>${years.map((y) => `<option ${sel(y, f.year)}>${y}</option>`).join('')}</select></label>
    <label>Minimum rating<select class="field" id="f-rating"><option value="">Any</option>${[9, 8, 7, 6, 5].map((r) => `<option value="${r}" ${sel(r, f.minRating)}>${r}+ / 10</option>`).join('')}</select></label>
    <label class="span2">Sort by<select class="field" id="f-sort"><option value="popularity" ${sel('popularity', f.sort)}>Popularity</option><option value="release_date" ${sel('release_date', f.sort)}>Release date (newest)</option><option value="rating" ${sel('rating', f.sort)}>TMDB rating</option><option value="user_rating" ${sel('user_rating', f.sort)}>Average user rating</option></select></label></div>
  <div id="grid" class="grid-movies mt" style="margin-top:32px"></div><div id="pager"></div></div>`;
  $('#f-genre').onchange = (e) => go({ genre: e.target.value });
  $('#f-year').onchange = (e) => go({ year: e.target.value });
  $('#f-rating').onchange = (e) => go({ minRating: e.target.value });
  $('#f-sort').onchange = (e) => go({ sort: e.target.value });

  const grid = $('#grid');
  const loader = () => {
    if (f.sort === 'user_rating') return api('movies/community', { params: { page: f.page } });
    if (f.q) return api('movies/search', { params: { q: f.q, page: f.page, year: f.year } });
    return api('movies/discover', { params: { page: f.page, genre: f.genre, year: f.year, minRating: f.minRating, sort: f.sort } });
  };
  await load(grid, loader, (d) => {
    let list = d.results;
    if (f.q || f.sort === 'user_rating') { // these endpoints can't filter everything server-side
      if (f.genre) list = list.filter((m) => m.genre_ids?.includes(Number(f.genre)));
      if (f.minRating) list = list.filter((m) => (m.userRating ?? m.vote_average) >= Number(f.minRating));
      if (f.sort === 'user_rating' && f.year) list = list.filter((m) => (m.release_date || '').startsWith(f.year));
    }
    if (f.q && f.sort === 'release_date') list = [...list].sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
    if (f.q && f.sort === 'rating') list = [...list].sort((a, b) => b.vote_average - a.vote_average);
    grid.className = list.length ? 'grid-movies' : '';
    grid.innerHTML = list.length ? list.map(movieCard).join('')
      : emptyState('search', 'No movies found', f.sort === 'user_rating' ? 'No one has reviewed a matching movie yet.' : 'Try adjusting your search or filters.', '<a class="btn btn-primary" href="browse.html">Reset filters</a>');
    pager($('#pager'), f.page, d.total_pages, (p) => { go({ page: p > 1 ? p : '' }); });
  }, skeletonCards(12));
})();
