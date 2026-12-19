import { init, api, state, $, $$, esc, img, year, fmtDate, runtime, score, icon, avatar, movieCard, emptyState, errorState, load, setTitle, toast, fail, goLogin } from '../core.js';

const skeleton = '<div class="container pt-nav"><div class="skeleton" style="height:300px"></div><div class="skeleton" style="height:200px;margin-top:24px"></div></div>';

(async function main() {
  if (!(await init('movie'))) return;
  const id = Number(new URLSearchParams(location.search).get('id'));
  const app = $('#app');
  if (!Number.isInteger(id) || id <= 0) { app.innerHTML = `<div class="container pt-nav">${errorState('Invalid movie link.')}</div>`; return; }
  await load(app, () => api('movies/details', { params: { id } }), render, skeleton);
})();

function render(m) {
  setTitle(m.title);
  const backdrop = img(m.backdrop_path, 'w1280');
  $('#app').innerHTML = `
  <div class="backdrop">${backdrop ? `<img src="${backdrop}" alt="">` : ''}</div>
  <div class="container detail">
    <div class="detail-poster">${m.poster_path ? `<img src="${img(m.poster_path)}" alt="${esc(m.title)} poster">` : `<div class="noposter">${icon('film', 'lg')}</div>`}</div>
    <div class="detail-main">
      <h1>${esc(m.title)} <span>(${esc(year(m.release_date))})</span></h1>
      ${m.tagline ? `<p class="tagline">${esc(m.tagline)}</p>` : ''}
      <div class="meta"><span>${icon('star', 'fill')}<b style="color:#fff">${score(m.vote_average)}</b> TMDB</span><a id="comm" class="hidden" href="#reviews" style="color:var(--brand-l)"></a>
        <span>${icon('cal', 'sm')}${esc(fmtDate(m.release_date))}</span><span>${icon('clock', 'sm')}${esc(runtime(m.runtime))}</span></div>
      <div class="chips" style="margin-top:16px">${m.genres.map((g) => `<a class="chip" style="padding:4px 12px;font-size:12px" href="browse.html?genre=${g.id}">${esc(g.name)}</a>`).join('')}</div>
      <div class="detail-actions" id="actions"></div>
      <h2 class="h">Overview</h2><p class="ov">${esc(m.overview || 'No overview available.')}</p>
      <dl class="info"><div><dt class="label">Director</dt><dd>${esc(m.director || 'Unknown')}</dd></div><div><dt class="label">Status</dt><dd>${esc(m.status || 'N/A')}</dd></div>
        <div class="full"><dt class="label">Production companies</dt><dd>${esc(m.production_companies.map((c) => c.name).join(', ') || 'Unknown')}</dd></div></dl>
    </div>
  </div>
  <div class="container">
    ${m.trailerKey ? `<section class="section" style="padding-top:32px"><div class="section-head"><h2>Official Trailer</h2></div><div class="trailer"><iframe title="${esc(m.title)} trailer" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.trailerKey)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div></section>` : ''}
    ${m.cast.length ? `<section class="section"><div class="section-head"><h2>Top Cast</h2></div><div class="cast">${m.cast.map((c) => `<div>${c.profile_path ? `<img src="${img(c.profile_path, 'w185')}" alt="${esc(c.name)}" loading="lazy">` : `<span class="noimg">${icon('user', 'lg')}</span>`}<b>${esc(c.name)}</b><small>${esc(c.character)}</small></div>`).join('')}</div></section>` : ''}
    <section class="section" id="reviews"><div class="rev-head"><div><h2>User Reviews</h2><p class="muted" id="rev-summary" style="font-size:14px;margin-top:4px"></p></div>
      <select class="field" id="rev-sort" aria-label="Sort reviews"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="highest">Highest rated</option></select></div>
      <div id="rev-composer" style="margin-bottom:24px"></div><div id="rev-list"></div></section>
  </div>
  ${m.similar.length ? `<section class="section"><div class="container"><div class="section-head"><h2>More Like This</h2></div><div class="row">${m.similar.map(movieCard).join('')}</div></div></section>` : ''}`;

  mountActions(m);
  mountReviews(m);
}

function mountActions(m) {
  const box = $('#actions');
  const draw = () => {
    const item = state.watch.get(m.id);
    box.innerHTML = `<button class="btn ${item ? 'btn-ghost' : 'btn-primary'}" data-wl="${m.id}">${icon(item ? 'bookmarkCheck' : 'bookmark')}${item ? 'In your watchlist' : 'Add to Watchlist'}</button>
      ${item ? `<button class="btn ${item.watched ? 'btn-primary' : 'btn-ghost'}" id="watched">${icon('check')}${item.watched ? 'Watched' : 'Mark as watched'}</button>` : ''}
      <a class="btn btn-ghost" href="#reviews">${state.user ? 'Write a review' : 'Read reviews'}</a>`;
  };
  draw();
  document.addEventListener('watchchange', draw);
  box.addEventListener('click', async (e) => {
    if (!e.target.closest('#watched')) return;
    const item = state.watch.get(m.id);
    try {
      const d = await api('watchlist/watched', { method: 'POST', body: { movieId: m.id, watched: !item.watched } });
      state.watch.set(m.id, d.item); draw(); toast(d.item.watched ? 'Marked as watched' : 'Marked as unwatched', 'success');
    } catch (err) { fail(err); }
  });
}

function mountReviews(m) {
  const list = $('#rev-list'), composer = $('#rev-composer');
  let sort = 'newest', data = null, mode = ''; // mode: '' | 'write' | 'edit'

  const fetchReviews = async () => {
    try { data = await api('reviews/movie', { params: { movieId: m.id, sort } }); drawAll(); }
    catch (e) { list.innerHTML = errorState(e.message); $('[data-retry]', list)?.addEventListener('click', fetchReviews); }
  };

  function drawSummary() {
    const s = data.stats;
    $('#rev-summary').innerHTML = s.count ? `${icon('star', 'fill sm')} <b style="color:#fff">${s.average}</b>/10 from ${s.count} review${s.count > 1 ? 's' : ''}` : '';
    const c = $('#comm');
    c.classList.toggle('hidden', !s.count);
    c.innerHTML = s.count ? `${icon('users', 'sm')} <b>${s.average}</b> from ${s.count} user${s.count > 1 ? 's' : ''}` : '';
  }

  function drawComposer() {
    if (!state.user) { composer.innerHTML = `<div class="card" style="padding:20px;display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center"><p class="muted" style="font-size:14px">Log in to share your thoughts on this movie.</p><button class="btn btn-primary" id="to-login">Log in to review</button></div>`; $('#to-login').onclick = goLogin; return; }
    if (data.myReview && mode !== 'edit') { composer.innerHTML = ''; return; }
    if (mode === '') { composer.innerHTML = `<button class="btn btn-primary" id="open-form">${icon('pencil')}Write a review</button>`; $('#open-form').onclick = () => { mode = 'write'; drawComposer(); $('#rt')?.focus(); }; return; }
    const ex = mode === 'edit' ? data.myReview : null;
    let rating = ex?.rating || 0;
    composer.innerHTML = `<form class="card form-card" novalidate><h3>${ex ? 'Edit your review' : 'Write a review'}</h3>
      <div><span class="label">Your rating</span><div class="stars" role="radiogroup" aria-label="Rating from 1 to 10">${Array.from({ length: 10 }, (_, i) => `<button type="button" role="radio" data-n="${i + 1}" aria-label="${i + 1} out of 10">${icon('star')}</button>`).join('')}<span class="val"></span></div></div>
      <div><label class="label" for="rt">Title</label><input id="rt" class="field" maxlength="100" placeholder="Sum it up in a line" value="${esc(ex?.reviewTitle || '')}"></div>
      <div><label class="label" for="rx">Review</label><textarea id="rx" class="field" maxlength="2000" placeholder="What did you think?">${esc(ex?.reviewText || '')}</textarea><div class="counter"><span id="cnt">${(ex?.reviewText || '').length}</span>/2000</div></div>
      <div class="actions"><button class="btn btn-primary" type="submit">${ex ? 'Save changes' : 'Post review'}</button><button class="btn btn-ghost" type="button" id="cancel">Cancel</button></div></form>`;
    const stars = $$('.stars button', composer), val = $('.stars .val', composer);
    const paint = (n) => { stars.forEach((s, i) => s.classList.toggle('on', i < n)); val.textContent = n ? `${n}/10` : 'Rate'; };
    paint(rating);
    stars.forEach((s) => { s.onmouseenter = () => paint(Number(s.dataset.n)); s.onclick = () => { rating = Number(s.dataset.n); paint(rating); }; });
    $('.stars', composer).onmouseleave = () => paint(rating);
    $('#rx').oninput = (e) => { $('#cnt').textContent = e.target.value.length; };
    $('#cancel').onclick = () => { mode = ''; drawComposer(); };
    $('form', composer).onsubmit = async (e) => {
      e.preventDefault();
      const title = $('#rt').value.trim(), text = $('#rx').value.trim();
      if (!rating) return toast('Please choose a rating from 1 to 10', 'error');
      if (title.length < 3) return toast('Review title must be at least 3 characters', 'error');
      if (text.length < 10) return toast('Review must be at least 10 characters', 'error');
      const btn = $('button[type=submit]', composer); btn.disabled = true;
      try {
        if (ex) await api('reviews/update', { method: 'POST', body: { id: ex.id, rating, reviewTitle: title, reviewText: text } });
        else await api('reviews/create', { method: 'POST', body: { movieId: m.id, rating, reviewTitle: title, reviewText: text } });
        toast(ex ? 'Review updated' : 'Review posted', 'success');
        mode = ''; await fetchReviews();
      } catch (err) { fail(err); btn.disabled = false; }
    };
  }

  function drawList() {
    if (!data.reviews.length) { list.innerHTML = emptyState('msg', 'No reviews yet', 'Be the first to review this movie.'); return; }
    list.innerHTML = data.reviews.map((r) => {
      const own = state.user && r.user.id === state.user.id;
      return `<article class="card review ${own ? 'own' : ''}" data-id="${r.id}"><header>${avatar(r.user, 'md')}<div><b>${esc(r.user.name)}${own ? '<span class="you">You</span>' : ''}</b><small>${esc(fmtDate(r.createdAt))}${r.updatedAt !== r.createdAt ? ' (edited)' : ''}</small></div><span class="score">${icon('star', 'fill sm')}${r.rating}/10</span></header>
      <h3>${esc(r.reviewTitle)}</h3><p>${esc(r.reviewText)}</p>
      <footer><button class="btn btn-ghost btn-sm ${r.likedByMe ? 'liked' : ''}" data-act="like" ${own ? 'disabled' : ''}>${icon('thumbs', 'sm')}Helpful · ${r.likesCount}</button>
      ${own ? `<button class="btn btn-ghost btn-sm" data-act="edit">${icon('pencil', 'sm')}Edit</button>` : ''}${own || state.user?.role === 'admin' ? `<button class="btn btn-danger btn-sm" data-act="delete">${icon('trash', 'sm')}Delete</button>` : ''}</footer></article>`;
    }).join('');
  }

  const drawAll = () => { drawSummary(); drawComposer(); drawList(); };

  list.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const r = data.reviews.find((x) => x.id === Number(b.closest('[data-id]').dataset.id));
    try {
      if (b.dataset.act === 'like') {
        if (!state.user) { toast('Log in to like reviews', 'info'); return; }
        await api('reviews/like', { method: 'POST', body: { id: r.id } }); await fetchReviews();
      } else if (b.dataset.act === 'edit') { mode = 'edit'; drawComposer(); composer.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if (b.dataset.act === 'delete' && confirm('Delete this review? This cannot be undone.')) {
        await api('reviews/delete', { method: 'POST', body: { id: r.id } }); toast('Review deleted', 'success'); mode = ''; await fetchReviews();
      }
    } catch (err) { fail(err); }
  });
  $('#rev-sort').onchange = (e) => { sort = e.target.value; fetchReviews(); };
  list.innerHTML = '<div class="skeleton" style="height:110px"></div>';
  if (location.hash === '#reviews') setTimeout(() => $('#reviews').scrollIntoView(), 300);
  fetchReviews();
}
