/* ==========================================================================
   movie.js v2 — Movie details. Rating + platform prominent. No Watch Now.
   ========================================================================== */

function getMovieIdFromUrl() {
  const id = Number(new URLSearchParams(window.location.search).get("id"));
  return Number.isFinite(id) && id > 0 ? id : null;
}
function fmtRuntime(m) {
  if (!m) return "—";
  return `${Math.floor(m/60)}h ${m%60}m`;
}
function fmtRating(v) { return v ? Number(v).toFixed(1) : "—"; }
function yearOf(d) { return d ? d.slice(0,4) : "—"; }
function escHtml(s) { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

function getProviders(watchProviders) {
  if (!watchProviders?.results) return [];
  const r = watchProviders.results.IN || watchProviders.results.US || {};
  return r.flatrate || [];
}

async function initMoviePage() {
  bindCardEvents(document.body);
  const id = getMovieIdFromUrl();
  const root = document.getElementById("movie-root");
  if (!id) { root.innerHTML = emptyHTML("🎬","No movie selected","Go back home and click a title."); return; }
  if (!TMDB.hasKey()) {
    root.innerHTML = `<div class="api-key-banner" style="margin:120px var(--pad) 0"><span style="font-size:20px">🎬</span><div><h3>Add your TMDB API key</h3><p>Open <code>js/api.js</code> and paste your key into <code>API_KEY</code>.</p></div></div>`;
    return;
  }
  try {
    const movie = await TMDB.movieDetails(id);
    renderMovie(movie);
  } catch {
    root.innerHTML = emptyHTML("⚠️","Couldn't load this title","It may not exist or there was a network issue.");
  }
}

function emptyHTML(icon, title, msg) {
  return `<div class="empty-state" style="padding-top:160px"><span class="empty-icon">${icon}</span><h3>${title}</h3><p>${msg}</p><a href="index.html" class="btn btn-curtain">Back to Discover</a></div>`;
}

function renderMovie(movie) {
  document.title = `${movie.title} — StageVerse`;
  const providers = getProviders(movie["watch/providers"]);
  const saved = Watchlist.isSaved(movie.id);
  const root = document.getElementById("movie-root");

  root.innerHTML = `
    <section class="movie-hero">
      <div class="movie-hero-backdrop" style="background-image:url(${TMDB.backdropUrl(movie.backdrop_path)})"></div>
      <div class="movie-detail-grid">
        <div class="movie-detail-poster">
          <img src="${TMDB.posterUrl(movie.poster_path,'w500')}" alt="${escHtml(movie.title)}">
        </div>
        <div class="movie-detail-info">
          <h1 class="marquee-heading">${escHtml(movie.title)}</h1>
          ${movie.tagline ? `<p class="movie-tagline">"${escHtml(movie.tagline)}"</p>` : ""}

          <div class="movie-rating-row">
            <div>
              <div class="big-rating">★ ${fmtRating(movie.vote_average)}</div>
              <div class="big-rating-label">OUT OF 10</div>
            </div>
            <div class="vote-count">${movie.vote_count ? movie.vote_count.toLocaleString() + " votes" : ""}</div>
          </div>

          <div class="movie-meta-row">
            <span>${yearOf(movie.release_date)}</span>
            <span>${fmtRuntime(movie.runtime)}</span>
            <span>${movie.original_language?.toUpperCase() || "—"}</span>
          </div>

          <div class="genre-tags">
            ${(movie.genres||[]).map(g=>`<span class="genre-tag">${escHtml(g.name)}</span>`).join("")}
          </div>

          <div class="platforms-section">
            <div class="platforms-label">Where to watch</div>
            <div class="platforms-row">
              ${providers.length
                ? providers.map(p=>`<div class="platform-logo-chip">${p.logo_path?`<img src="${TMDB.posterUrl(p.logo_path,'w92')}" alt="${escHtml(p.provider_name)}">`:""}<span>${escHtml(p.provider_name)}</span></div>`).join("")
                : `<span class="no-platform">Not currently on major streaming platforms in India</span>`}
            </div>
          </div>

          <div class="movie-detail-actions" data-movies='${JSON.stringify([{id:movie.id,title:movie.title,poster_path:movie.poster_path,vote_average:movie.vote_average,release_date:movie.release_date}])}'>
            <button class="btn btn-curtain watchlist-toggle ${saved?"saved":""}" data-action="toggle-watchlist" data-movie-id="${movie.id}" id="wl-btn">
              ${saved ? "✓ In Watchlist" : "+ Add to Watchlist"}
            </button>
            <a href="index.html" class="btn btn-ghost">← Back</a>
          </div>
        </div>
      </div>
    </section>

    <section class="movie-body">
      <div class="movie-overview">
        <h2>Overview</h2>
        <p>${escHtml(movie.overview || "No overview available.")}</p>
        <h2>Cast</h2>
        <div class="cast-grid">${renderCast(movie.credits)}</div>
      </div>
      <div class="movie-side">
        <h2>Study Notes</h2>
        <p style="font-size:13px;color:var(--color-text-dim);line-height:1.6;margin-bottom:20px">
          ${getStudyNote(movie)}
        </p>
        <h2>Details</h2>
        <table style="width:100%;font-size:12.5px;border-collapse:collapse">
          ${[
            ["Budget", movie.budget ? "$" + movie.budget.toLocaleString() : "N/A"],
            ["Revenue", movie.revenue ? "$" + movie.revenue.toLocaleString() : "N/A"],
            ["Status", movie.status || "—"],
            ["Language", movie.original_language?.toUpperCase() || "—"],
          ].map(([k,v])=>`<tr><td style="color:var(--color-text-faint);padding:6px 0;border-bottom:1px solid var(--color-border)">${k}</td><td style="padding:6px 0 6px 12px;border-bottom:1px solid var(--color-border)">${v}</td></tr>`).join("")}
        </table>
      </div>
    </section>

    <section class="similar-section" id="similar-section"></section>`;

  document.getElementById("wl-btn").addEventListener("click", () => {
    const m = {id:movie.id,title:movie.title,poster_path:movie.poster_path,vote_average:movie.vote_average,release_date:movie.release_date};
    const now = Watchlist.toggle(m);
    const btn = document.getElementById("wl-btn");
    btn.classList.toggle("saved", now);
    btn.textContent = now ? "✓ In Watchlist" : "+ Add to Watchlist";
    Toast.show(now ? "Added to watchlist" : "Removed from watchlist", now ? "success" : "default");
  });

  renderSimilar(movie.similar);
}

function renderCast(credits) {
  if (!credits?.cast?.length) return `<p style="color:var(--color-text-faint);font-size:13px">No cast info available.</p>`;
  return credits.cast.slice(0,6).map(c=>`
    <div class="cast-member">
      <div class="cast-photo"><img src="${TMDB.posterUrl(c.profile_path,'w185')}" alt="${escHtml(c.name)}" loading="lazy"></div>
      <div class="cast-name">${escHtml(c.name)}</div>
      <div class="cast-role">${escHtml(c.character||"")}</div>
    </div>`).join("");
}

function getStudyNote(movie) {
  const genres = (movie.genres||[]).map(g=>g.name.toLowerCase());
  if (genres.includes("drama")) return "Study the emotional arcs and use of silence — drama films are gold for stage scene-work and finding the pause between lines.";
  if (genres.includes("comedy")) return "Watch for timing, physical reactions, and how comedy is built through rhythm — directly applicable to physical comedy on stage.";
  if (genres.includes("thriller")) return "Note how tension is built without exposition — a masterclass in physical and environmental storytelling.";
  return "Reference this for performance study — observe how screen acting differs from stage, and what translates directly.";
}

function renderSimilar(similar) {
  const sec = document.getElementById("similar-section");
  if (!similar?.results?.length) { sec.style.display="none"; return; }
  sec.innerHTML = `
    <h2 class="marquee-heading" style="margin:0 0 16px">More Like This</h2>
    <div class="row-scroll-wrap">
      <div class="row-scroll" id="similar-row"></div>
    </div>`;
  const row = sec.querySelector("#similar-row");
  const movies = similar.results.slice(0,12);
  row.innerHTML = movies.map(m=>movieCardHTML(m)).join("");
  attachMovieData(row, movies);
}

document.addEventListener("DOMContentLoaded", async () => {
  await initHeader();
  initMoviePage();
});
