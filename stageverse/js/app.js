/* ==========================================================================
   app.js v2.1 — StageVerse. Fixed: featured card layout, dramatics dropdown.
   ========================================================================== */

/* ----------------------------- Toasts ------------------------------------ */
const Toast = (() => {
  let stack;
  function ensureStack() {
    if (!stack) { stack = document.createElement("div"); stack.className = "toast-stack"; document.body.appendChild(stack); }
    return stack;
  }
  function show(msg, type = "default") {
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = msg;
    ensureStack().appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
  return { show };
})();

/* ----------------------------- Utilities --------------------------------- */
function escapeHtml(str) {
  const d = document.createElement("div"); d.textContent = str; return d.innerHTML;
}
function yearOf(d) { return d ? d.slice(0, 4) : "—"; }
function fmtRating(v) { return v ? Number(v).toFixed(1) : "—"; }

/* ----------------------------- Header ------------------------------------ */
async function initHeader() {
  const header = document.querySelector(".site-header");
  if (header) window.addEventListener("scroll", () => header.classList.toggle("scrolled", window.scrollY > 10));

  renderAuthState();

  // Profile menu
  document.addEventListener("click", (e) => {
    const pill = e.target.closest(".profile-pill");
    const menu = document.querySelector(".profile-menu");
    if (!menu) return;
    if (pill) { menu.classList.toggle("open"); return; }
    menu.classList.remove("open");
  });

  // Logout
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-action='logout']")) {
      Auth.logout();
      Toast.show("Logged out.", "success");
      setTimeout(() => window.location.href = "index.html", 500);
    }
  });

  // Search
  const sf = document.querySelector(".search-form");
  if (sf) sf.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = sf.querySelector("input").value.trim();
    if (q) window.location.href = `index.html?search=${encodeURIComponent(q)}`;
  });

  // Dramatics dropdown — populate FIRST, wire toggle AFTER
  await loadDramaticsNav();

  const dramNav = document.querySelector(".dramatics-nav");
  const dramTrigger = document.querySelector(".dramatics-trigger");
  if (dramNav && dramTrigger) {
    dramTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      dramNav.classList.toggle("open");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".dramatics-nav")) dramNav.classList.remove("open");
    });
  }
}

async function loadDramaticsNav() {
  const dropdown = document.querySelector(".dramatics-dropdown");
  if (!dropdown) return;
  try {
    const res = await fetch("data/theatreCategories.json");
    if (!res.ok) throw new Error("fetch failed");
    const data = await res.json();
    dropdown.innerHTML = data.categories.map(cat => `
      <div class="drama-item" data-slug="${cat.slug}">
        <span class="icon">${cat.icon}</span>
        <div class="info">
          <div class="name">${cat.label}</div>
          <div class="desc">${cat.description.slice(0, 50)}…</div>
        </div>
      </div>`).join("");
    dropdown.addEventListener("click", (e) => {
      const item = e.target.closest(".drama-item");
      if (item) window.location.href = `index.html?dramatics=${item.dataset.slug}`;
    });
  } catch (err) {
    // fallback static list so dropdown is never empty
    const fallback = [
      {slug:"stage-plays",icon:"🎭",label:"Stage Plays"},
      {slug:"mime",icon:"🤫",label:"Mime"},
      {slug:"nukkad-natak",icon:"🪧",label:"Nukkad Natak"},
      {slug:"physical-comedy",icon:"🤸",label:"Physical Comedy"},
      {slug:"monologue",icon:"🎙️",label:"Monologue"},
      {slug:"absurdist",icon:"🌀",label:"Absurdist Theatre"},
      {slug:"tragedy",icon:"🎻",label:"Tragedy"},
      {slug:"folk-theatre",icon:"🥁",label:"Folk Theatre"},
      {slug:"experimental",icon:"🧪",label:"Experimental"},
      {slug:"dance-drama",icon:"💃",label:"Dance-Drama"},
      {slug:"classics",icon:"📜",label:"Classics Row"},
      {slug:"screen-adaptations",icon:"🎬",label:"Stage → Screen"},
    ];
    dropdown.innerHTML = fallback.map(cat => `
      <div class="drama-item" data-slug="${cat.slug}">
        <span class="icon">${cat.icon}</span>
        <div class="info"><div class="name">${cat.label}</div></div>
      </div>`).join("");
    dropdown.addEventListener("click", (e) => {
      const item = e.target.closest(".drama-item");
      if (item) window.location.href = `index.html?dramatics=${item.dataset.slug}`;
    });
  }
}

function renderAuthState() {
  const actionsEl = document.querySelector(".header-actions");
  if (!actionsEl) return;
  const user = Auth.getCurrentUser();
  if (user) {
    const initial = user.name.trim().charAt(0).toUpperCase();
    actionsEl.innerHTML = `
      <div class="profile-pill">
        <span class="profile-avatar">${initial}</span>
        <span>${escapeHtml(user.name.split(" ")[0])}</span>
        <div class="profile-menu">
          <a href="watchlist.html">🎟️ My Watchlist</a>
          <a href="greenroom.html">🟢 The Green Room</a>
          <button type="button" data-action="logout">↩ Logout</button>
        </div>
      </div>`;
  } else {
    actionsEl.innerHTML = `
      <a href="login.html" class="btn btn-ghost btn-sm">Log In</a>
      <a href="signup.html" class="btn btn-curtain btn-sm">Sign Up</a>`;
  }
}

/* ----------------------------- Card rendering ---------------------------- */
function movieCardHTML(movie, dramaTag = "") {
  const year = yearOf(movie.release_date);
  const rating = fmtRating(movie.vote_average);
  const saved = Watchlist.isSaved(movie.id);
  const poster = TMDB.posterUrl(movie.poster_path);
  return `
    <div class="movie-card" data-movie-id="${movie.id}">
      <div class="movie-card-poster">
        <img src="${poster}" alt="${escapeHtml(movie.title)}" loading="lazy">
        ${dramaTag ? `<span class="drama-tag">${escapeHtml(dramaTag)}</span>` : ""}
        <button class="watchlist-toggle ${saved ? "saved" : ""}"
          data-action="toggle-watchlist" data-movie-id="${movie.id}" aria-label="Toggle watchlist">
          ${saved ? "✓" : "+"}
        </button>
        <div class="movie-card-overlay">
          <span class="card-detail-btn" data-action="go-detail" data-movie-id="${movie.id}">Details & Platforms</span>
        </div>
      </div>
      <div class="movie-card-meta">
        <div class="movie-card-title">${escapeHtml(movie.title)}</div>
        <div class="movie-card-sub">
          <span class="rating-chip">★ ${rating}</span>
          <span>${year}</span>
        </div>
      </div>
    </div>`;
}

function skeletonRowHTML(n = 7) {
  return Array.from({ length: n }, () => `<div class="skeleton skeleton-card"></div>`).join("");
}

function attachMovieData(el, movies) {
  el.dataset.movies = JSON.stringify(movies.map(m => ({
    id: m.id, title: m.title, poster_path: m.poster_path,
    vote_average: m.vote_average, release_date: m.release_date,
  })));
}

/* ----------------------------- Card events ------------------------------- */
function bindCardEvents(root) {
  root.addEventListener("click", (e) => {
    const wBtn = e.target.closest("[data-action='toggle-watchlist']");
    if (wBtn) {
      e.stopPropagation();
      const id = Number(wBtn.dataset.movieId);
      const rowEl = wBtn.closest("[data-movies]");
      if (!rowEl) return;
      const movie = JSON.parse(rowEl.dataset.movies).find(m => m.id === id);
      if (!movie) return;
      const now = Watchlist.toggle(movie);
      wBtn.classList.toggle("saved", now);
      wBtn.textContent = now ? "✓" : "+";
      Toast.show(now ? `"${movie.title}" added` : `Removed "${movie.title}"`, now ? "success" : "default");
      return;
    }
    const dBtn = e.target.closest("[data-action='go-detail']");
    if (dBtn) { window.location.href = `movie.html?id=${dBtn.dataset.movieId}`; return; }
    const card = e.target.closest(".movie-card");
    if (card) window.location.href = `movie.html?id=${card.dataset.movieId}`;
  });
}

/* ----------------------------- Row builder ------------------------------- */
async function buildRow({ container, title, subtitle, fetcher, dramaTag = "" }) {
  const wrap = document.createElement("div");
  wrap.className = "content-section";
  wrap.innerHTML = `
    <div class="section-head">
      <h2 class="marquee-heading">${title}${subtitle ? `<span class="heading-sub">${subtitle}</span>` : ""}</h2>
    </div>
    <div class="row-scroll-wrap">
      <button class="row-nav prev">‹</button>
      <div class="row-scroll">${skeletonRowHTML()}</div>
      <button class="row-nav next">›</button>
    </div>`;
  container.appendChild(wrap);
  const scrollEl = wrap.querySelector(".row-scroll");
  wrap.querySelector(".prev").addEventListener("click", () => scrollEl.scrollBy({ left: -560, behavior: "smooth" }));
  wrap.querySelector(".next").addEventListener("click", () => scrollEl.scrollBy({ left: 560, behavior: "smooth" }));
  try {
    const movies = await fetcher();
    if (!movies || movies.length === 0) {
      scrollEl.innerHTML = `<p style="color:var(--color-text-faint);font-size:13px;padding:8px 0">No titles found.</p>`;
      return;
    }
    scrollEl.innerHTML = movies.map(m => movieCardHTML(m, dramaTag)).join("");
    attachMovieData(scrollEl, movies);
  } catch (err) {
    scrollEl.innerHTML = err?.code === "NO_KEY"
      ? `<p style="color:var(--color-text-faint);font-size:13px;padding:8px 0">Add TMDB key in js/api.js.</p>`
      : `<p style="color:var(--color-text-faint);font-size:13px;padding:8px 0">Couldn't load this row right now.</p>`;
  }
}

/* ----------------------------- Homepage ---------------------------------- */
const GENRE_MAP = { Action: 28, Comedy: 35, Drama: 18, Thriller: 53 };

async function initHomepage() {
  bindCardEvents(document.body);
  if (!TMDB.hasKey()) showApiKeyBanner();

  const params = new URLSearchParams(window.location.search);
  const searchQ    = params.get("search");
  const dramSlug   = params.get("dramatics");
  const genreId    = params.get("genre");

  if (searchQ)  { await renderSearchResults(searchQ); return; }
  if (dramSlug) { await renderDramaticsCategory(dramSlug); return; }
  if (genreId)  { await renderGenreResults(genreId); return; }

  // Normal dashboard
  await renderFeaturedRef();
  renderUserStats();
  await renderRecommendedRow();
  await renderStandardRows();
  await renderDramaticsDiscovery();
  await renderClassicsRow();
  renderGreenRoomPreview();
}

function showApiKeyBanner() {
  const main = document.querySelector("main");
  const b = document.createElement("div");
  b.className = "api-key-banner";
  b.innerHTML = `<span style="font-size:20px">🎬</span><div>
    <h3>Add your TMDB API key to load movies</h3>
    <p>Open <code>js/api.js</code> and paste your key into <code>API_KEY</code>. Free at <code>themoviedb.org/settings/api</code>.</p>
  </div>`;
  main.prepend(b);
}

async function renderFeaturedRef() {
  const el = document.getElementById("featured-ref");
  if (!el) return;
  try {
    const data    = await TMDB.trending();
    const movie   = data.results[1] || data.results[0];
    if (!movie) return;
    const details   = await TMDB.movieDetails(movie.id);
    const providers = getIndianProviders(details["watch/providers"]);
    const movieData = { id: movie.id, title: movie.title, poster_path: movie.poster_path, vote_average: movie.vote_average, release_date: movie.release_date };

    el.innerHTML = `
      <div class="featured-ref-label">🎭 Featured Reference — Trending This Week</div>
      <div class="featured-ref-inner">
        <div class="featured-poster" style="cursor:pointer" data-action="go-detail" data-movie-id="${movie.id}">
          <img src="${TMDB.posterUrl(movie.poster_path)}" alt="${escapeHtml(movie.title)}">
        </div>
        <div style="min-width:0">
          <div class="featured-title">${escapeHtml(movie.title)}</div>
          <div class="featured-meta">
            <span class="star-rating">★ ${fmtRating(movie.vote_average)}</span>
            <span>${yearOf(movie.release_date)}</span>
            ${details.runtime ? `<span>${Math.floor(details.runtime/60)}h ${details.runtime%60}m</span>` : ""}
          </div>
          <div class="platform-chips">
            ${providers.length
              ? providers.map(p => `<span class="platform-chip available">${escapeHtml(p.provider_name)}</span>`).join("")
              : `<span class="platform-chip unavailable">Not on major platforms</span>`}
          </div>
          <div class="featured-why">${escapeHtml((movie.overview || "").slice(0, 220))}${(movie.overview || "").length > 220 ? "…" : ""}</div>
          <div class="featured-actions" data-movies='${JSON.stringify([movieData])}'>
            <button class="btn btn-curtain btn-sm watchlist-toggle ${Watchlist.isSaved(movie.id) ? "saved" : ""}"
              data-action="toggle-watchlist" data-movie-id="${movie.id}">
              ${Watchlist.isSaved(movie.id) ? "✓ In Watchlist" : "+ Watchlist"}
            </button>
            <a href="movie.html?id=${movie.id}" class="btn btn-ghost btn-sm">Full Details →</a>
          </div>
        </div>
      </div>`;

    el.querySelector("[data-action='go-detail']")?.addEventListener("click", () => {
      window.location.href = `movie.html?id=${movie.id}`;
    });
    el.addEventListener("click", (e) => {
      const wb = e.target.closest("[data-action='toggle-watchlist']");
      if (!wb) return;
      const moviesEl = wb.closest("[data-movies]");
      if (!moviesEl) return;
      const m = JSON.parse(moviesEl.dataset.movies).find(x => x.id === movie.id);
      if (!m) return;
      const now = Watchlist.toggle(m);
      wb.classList.toggle("saved", now);
      wb.textContent = now ? "✓ In Watchlist" : "+ Watchlist";
      Toast.show(now ? "Added to watchlist" : "Removed", now ? "success" : "default");
    });
  } catch (e) {
    el.innerHTML = `<p style="color:var(--color-text-faint);font-size:13px;padding:12px 0">Featured reference unavailable — check your API key or network.</p>`;
  }
}

function getIndianProviders(watchProviders) {
  if (!watchProviders?.results) return [];
  const r = watchProviders.results.IN || watchProviders.results.US || {};
  return r.flatrate || [];
}

function renderUserStats() {
  const el = document.getElementById("user-stats");
  if (!el) return;
  const user = Auth.getCurrentUser();
  const wCount = Watchlist.getList().length;
  if (user) {
    el.innerHTML = `
      <div class="stats-panel-label">Your Dashboard</div>
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-num">${wCount}</div><div class="stat-label">Watchlisted</div></div>
        <div class="stat-box"><div class="stat-num">${user.genres?.length || 0}</div><div class="stat-label">Genres Followed</div></div>
        <div class="stat-box"><div class="stat-num">12</div><div class="stat-label">Theatre Categories</div></div>
        <div class="stat-box"><div class="stat-num" style="font-size:18px;padding-top:4px">${escapeHtml(user.name.split(" ")[0])}</div><div class="stat-label">Logged in as</div></div>
      </div>`;
  } else {
    el.innerHTML = `
      <div class="stats-panel-label">Join StageVerse</div>
      <p style="font-size:13px;color:var(--color-text-dim);margin-bottom:16px;line-height:1.6">
        Save references, track your watchlist, and get genre-personalised rows.
      </p>
      <a href="signup.html" class="btn btn-curtain" style="width:100%;justify-content:center;display:flex">Sign Up Free</a>
      <a href="login.html" style="display:block;text-align:center;font-size:13px;color:var(--color-text-faint);margin-top:12px">
        Already have an account? Log in
      </a>`;
  }
}

async function renderRecommendedRow() {
  const user = Auth.getCurrentUser();
  if (!user?.genres?.length) return;
  const knownGenre = user.genres.find(g => GENRE_MAP[g]);
  if (!knownGenre) return;
  await buildRow({
    container: document.getElementById("content-rows"),
    title: "Recommended For You",
    subtitle: `Based on: ${user.genres.join(", ")}`,
    fetcher: async () => (await TMDB.byGenre(GENRE_MAP[knownGenre])).results.slice(0, 14),
  });
}

async function renderStandardRows() {
  const container = document.getElementById("content-rows");
  for (const { title, fetcher } of [
    { title: "Trending This Week", fetcher: async () => (await TMDB.trending()).results.slice(0, 14) },
    { title: "Top Rated",          fetcher: async () => (await TMDB.topRated()).results.slice(0, 14) },
    { title: "Now Playing",        fetcher: async () => (await TMDB.nowPlaying()).results.slice(0, 14) },
  ]) {
    await buildRow({ container, title, fetcher });
  }
}

async function renderDramaticsDiscovery() {
  const container = document.getElementById("theatre-rows");
  if (!container) return;
  let data;
  try { const r = await fetch("data/theatreCategories.json"); data = await r.json(); } catch { return; }

  const sec = document.createElement("div");
  sec.className = "content-section";
  sec.innerHTML = `
    <div class="section-head">
      <h2 class="marquee-heading">Dramatics Discovery<span class="heading-sub">12 curated categories — from mime to folk theatre</span></h2>
    </div>
    <div class="drama-discovery-grid" id="drama-grid"></div>`;
  container.appendChild(sec);

  const grid = sec.querySelector("#drama-grid");
  grid.innerHTML = data.categories.map(cat => `
    <div class="drama-cat-card" data-slug="${cat.slug}">
      <span class="drama-cat-icon">${cat.icon}</span>
      <div class="drama-cat-label">${cat.label}</div>
      <div class="drama-cat-desc">${cat.description}</div>
      <div class="drama-cat-count">${cat.movieIds.length} titles curated</div>
    </div>`).join("");
  grid.addEventListener("click", (e) => {
    const card = e.target.closest(".drama-cat-card");
    if (card) window.location.href = `index.html?dramatics=${card.dataset.slug}`;
  });
}

async function renderClassicsRow() {
  await buildRow({
    container: document.getElementById("content-rows"),
    title: "Classics Row",
    subtitle: "Pre-1970 stage-influenced cinema — foundations of the craft",
    fetcher: async () => {
      const r = await TMDB.request("/discover/movie", {
        sort_by: "vote_average.desc",
        "primary_release_date.lte": "1970-12-31",
        "vote_count.gte": "200",
      });
      return r.results.slice(0, 14);
    },
  });
}

function renderGreenRoomPreview() {
  const container = document.getElementById("performances-row");
  if (!container) return;
  const SAMPLE = [
    { title: "Andha Yug",             college: "St. Xavier's Dramatics Society", genre: "Stage Play",      rating: 4.6, color: "#1a3a28", icon: "🎭" },
    { title: "Silence of the Streets", college: "IIT Bombay Mime Club",           genre: "Mime",            rating: 4.3, color: "#1a2840", icon: "🤫" },
    { title: "Awaaz Do",               college: "DU Nukkad Collective",           genre: "Nukkad Natak",    rating: 4.8, color: "#3a2a10", icon: "🪧" },
    { title: "Masks We Wear",          college: "BITS Pilani Theatre Circle",     genre: "Physical Comedy", rating: 4.1, color: "#2a1a3a", icon: "🤸" },
    { title: "The Last Rehearsal",     college: "NSD Student Wing",               genre: "Experimental",    rating: 4.7, color: "#3a1a20", icon: "🧪" },
    { title: "Tamasha Reloaded",       college: "Pune Arts Academy",              genre: "Folk Theatre",    rating: 4.5, color: "#1a3a36", icon: "🥁" },
  ];
  const sec = document.createElement("div");
  sec.className = "content-section";
  sec.innerHTML = `
    <div class="section-head">
      <h2 class="marquee-heading">The Green Room<span class="heading-sub">Student performances — your stage, your work</span></h2>
      <a href="greenroom.html" class="see-all">Share yours →</a>
    </div>
    <div class="row-scroll-wrap">
      <div class="row-scroll" id="gr-scroll"></div>
    </div>`;
  container.appendChild(sec);
  const scroll = sec.querySelector("#gr-scroll");
  scroll.innerHTML = SAMPLE.map(p => `
    <div class="movie-card" style="cursor:default">
      <div class="movie-card-poster" style="background:${p.color};display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px">
        <span style="font-size:32px">${p.icon}</span>
        <span style="font-family:var(--font-display);font-size:12px;letter-spacing:.04em;padding:0 8px;text-align:center;color:var(--color-text-dim)">${escapeHtml(p.genre)}</span>
        <div class="movie-card-overlay" style="opacity:1;background:linear-gradient(to top,rgba(9,14,11,0.95),transparent 65%)">
          <a href="greenroom.html" class="card-detail-btn">View in Green Room</a>
        </div>
      </div>
      <div class="movie-card-meta">
        <div class="movie-card-title">${escapeHtml(p.title)}</div>
        <div class="movie-card-sub"><span class="rating-chip">★ ${p.rating}</span></div>
        <div style="font-size:10.5px;color:var(--color-text-faint);margin-top:2px">${escapeHtml(p.college)}</div>
      </div>
    </div>`).join("");
}

/* ----------------------------- Special views ----------------------------- */
async function renderDramaticsCategory(slug) {
  const main = document.querySelector("main");
  let data;
  try { const r = await fetch("data/theatreCategories.json"); data = await r.json(); } catch { return; }
  const cat = data.categories.find(c => c.slug === slug);
  if (!cat) return;

  const sec = document.createElement("div");
  sec.className = "content-section";
  sec.style.paddingTop = "32px";
  sec.innerHTML = `
    <div style="margin-bottom:12px"><a href="index.html" style="font-size:13px;color:var(--color-text-faint)">← Back to Discover</a></div>
    <div class="section-head">
      <h2 class="marquee-heading">${cat.icon} ${cat.label}<span class="heading-sub">${cat.description}</span></h2>
    </div>
    <div id="cat-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:18px"></div>`;
  main.appendChild(sec);
  const grid = sec.querySelector("#cat-grid");
  grid.innerHTML = skeletonRowHTML(8);
  try {
    const movies = await TMDB.moviesByIds(cat.movieIds);
    grid.innerHTML = movies.map(m => movieCardHTML(m, cat.label)).join("");
    attachMovieData(grid, movies);
  } catch {}
}

async function renderSearchResults(q) {
  const main = document.querySelector("main");
  const sec = document.createElement("div");
  sec.className = "content-section";
  sec.style.paddingTop = "32px";
  sec.innerHTML = `
    <div style="margin-bottom:12px"><a href="index.html" style="font-size:13px;color:var(--color-text-faint)">← Back</a></div>
    <div class="section-head">
      <h2 class="marquee-heading">Search Results<span class="heading-sub">"${escapeHtml(q)}"</span></h2>
    </div>
    <div id="search-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:18px"></div>`;
  main.appendChild(sec);
  const grid = sec.querySelector("#search-grid");
  grid.innerHTML = skeletonRowHTML(10);
  try {
    const data = await TMDB.search(q);
    if (!data.results?.length) {
      grid.innerHTML = `<div class="empty-state"><span class="empty-icon">🔍</span><h3>No results</h3><p>Try a different title or spelling.</p></div>`;
      return;
    }
    const movies = data.results.slice(0, 20);
    grid.innerHTML = movies.map(m => movieCardHTML(m)).join("");
    attachMovieData(grid, movies);
  } catch {}
}

async function renderGenreResults(genreId) {
  const main = document.querySelector("main");
  const sec = document.createElement("div");
  sec.className = "content-section";
  sec.style.paddingTop = "32px";
  sec.innerHTML = `
    <div style="margin-bottom:12px"><a href="index.html" style="font-size:13px;color:var(--color-text-faint)">← Back</a></div>
    <h2 class="marquee-heading" style="margin-bottom:20px">Genre Picks</h2>
    <div id="genre-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:18px"></div>`;
  main.appendChild(sec);
  const grid = sec.querySelector("#genre-grid");
  grid.innerHTML = skeletonRowHTML(10);
  try {
    const data  = await TMDB.byGenre(genreId);
    const movies = data.results.slice(0, 20);
    grid.innerHTML = movies.map(m => movieCardHTML(m)).join("");
    attachMovieData(grid, movies);
  } catch {}
}

document.addEventListener("DOMContentLoaded", async () => {
  await initHeader();
  if (document.body.dataset.page === "home") initHomepage();
});
