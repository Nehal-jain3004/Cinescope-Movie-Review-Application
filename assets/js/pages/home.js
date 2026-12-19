import { init, api, state, $, $$, esc, img, year, score, icon, movieCard, wlButton, skeletonCards, emptyState, load } from '../core.js';

function hero(movies) {
  const list = movies.filter((m) => m.backdrop_path).slice(0, 5);
  if (!list.length) return '';
  const slides = list.map((m, i) => `<div class="hero-slide ${i === 0 ? 'on' : ''}">${`<img src="${img(m.backdrop_path, 'w1280')}" alt="" ${i ? 'loading="lazy"' : ''}>`}</div>`).join('');
  return `<section class="hero" aria-label="Featured movie">${slides}
    <div class="container hero-content"><div class="hero-copy" id="hero-copy"></div></div>
    <div class="container hero-dots">${list.map((_, i) => `<button class="${i === 0 ? 'on' : ''}" data-i="${i}" aria-label="Show featured movie ${i + 1}"></button>`).join('')}</div></section>`;
}
function heroCopy(m) {
  return `<span class="tag">Trending this week</span><h1>${esc(m.title)}</h1>
  <div class="meta"><span class="rate" style="position:static">${icon('star', 'fill')}${score(m.vote_average)}</span><span>${esc(year(m.release_date))}</span>${(m.genre_ids || []).slice(0, 3).map((g) => state.genreMap[g] ? `<span class="pill">${esc(state.genreMap[g])}</span>` : '').join('')}</div>
  <p>${esc(m.overview)}</p>
  <div class="hero-btns"><a class="btn btn-primary" href="movie.html?id=${m.id}">${icon('info')}View Details</a>
  <button class="btn ${state.watch.has(m.id) ? 'btn-ghost' : 'btn-primary'}" data-wl="${m.id}">${icon(state.watch.has(m.id) ? 'bookmarkCheck' : 'bookmark')}${state.watch.has(m.id) ? 'In your watchlist' : 'Add to Watchlist'}</button></div>`;
}

function rowSection({ id, title, sub = '', href = '' }) {
  return `<section class="section"><div class="container"><div class="section-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
    <div class="section-tools">${href ? `<a href="${href}">See all</a>` : ''}<button class="circle-btn" data-scroll="-1" data-for="${id}" aria-label="Scroll left">${icon('left', 'sm')}</button><button class="circle-btn" data-scroll="1" data-for="${id}" aria-label="Scroll right">${icon('right', 'sm')}</button></div></div>
    <div id="${id}" class="row"></div></div></section>`;
}
const rowSkeleton = skeletonCards(7);

(async function main() {
  if (!(await init('home'))) return;
  const app = $('#app');
  app.innerHTML = `<div id="hero"><div class="skeleton" style="height:75vh;min-height:500px;border-radius:0"></div></div><div style="margin-top:-40px;position:relative;z-index:5">
    ${rowSection({ id: 'r-trending', title: 'Trending Movies', sub: 'What everyone is watching this week', href: 'browse.html?sort=popularity' })}
    <section class="section"><div class="container"><div class="section-head"><h2>Browse by Genre</h2></div><div class="chips">${state.genres.map((g) => `<a class="chip" href="browse.html?genre=${g.id}">${esc(g.name)}</a>`).join('')}</div></div></section>
    ${rowSection({ id: 'r-top', title: 'Top Rated', sub: 'Critically acclaimed favourites', href: 'browse.html?sort=rating' })}
    ${rowSection({ id: 'r-pop', title: 'Popular Movies', href: 'browse.html?sort=popularity' })}
    ${rowSection({ id: 'r-up', title: 'Upcoming', sub: 'Coming soon to theatres' })}
    ${rowSection({ id: 'r-rec', title: 'Recently Reviewed', sub: 'Fresh opinions from the CineScope community', href: 'browse.html?sort=user_rating' })}</div>`;

  const fillRow = (id, loader, empty) => load($('#' + id), loader, (d) => {
    $('#' + id).innerHTML = d.results.length ? d.results.map((m) => movieCard(m)).join('') : empty || '';
  }, rowSkeleton);

  // Hero uses the same trending request as the first row
  api('movies/list', { params: { type: 'trending' } }).then((d) => {
    $('#hero').innerHTML = hero(d.results);
    const list = d.results.filter((m) => m.backdrop_path).slice(0, 5);
    if (!list.length) return;
    let i = 0, timer;
    const show = (n) => {
      i = n; $$('.hero-slide').forEach((s, k) => s.classList.toggle('on', k === n));
      $$('.hero-dots button').forEach((b, k) => b.classList.toggle('on', k === n));
      $('#hero-copy').innerHTML = heroCopy(list[n]);
    };
    show(0);
    const start = () => { clearInterval(timer); timer = setInterval(() => show((i + 1) % list.length), 8000); };
    $('.hero-dots').onclick = (e) => { const b = e.target.closest('button'); if (b) { show(Number(b.dataset.i)); start(); } };
    document.addEventListener('watchchange', () => show(i));
    start();
    fillRow('r-trending', async () => d);
  }).catch(() => { $('#hero').innerHTML = ''; fillRow('r-trending', () => api('movies/list', { params: { type: 'trending' } })); });

  fillRow('r-top', () => api('movies/list', { params: { type: 'top_rated' } }));
  fillRow('r-pop', () => api('movies/list', { params: { type: 'popular' } }));
  fillRow('r-up', () => api('movies/list', { params: { type: 'upcoming' } }));
  fillRow('r-rec', () => api('movies/recent'), emptyState('msg', 'No reviews yet', 'Be the first to review a movie and it will show up here.', '<a class="btn btn-primary" href="browse.html">Find a movie</a>'));

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-scroll]'); if (!b) return;
    const row = $('#' + b.dataset.for); row.scrollBy({ left: Number(b.dataset.scroll) * row.clientWidth * 0.8, behavior: 'smooth' });
  });
})();
