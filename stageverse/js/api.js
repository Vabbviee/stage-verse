/* ==========================================================================
   api.js — StageVerse's single point of contact with TMDB.
   Every other file calls functions from here. Nothing else touches fetch()
   directly for movie data. This keeps the API key, base URLs, caching, and
   error handling in exactly one place.
   ========================================================================== */

const TMDB = (() => {
  /* -----------------------------------------------------------------------
     PUT YOUR TMDB API KEY HERE.
     Get one free at https://www.themoviedb.org/settings/api
     This is the ONLY line you need to edit to make the entire site live.
     ----------------------------------------------------------------------- */
  const API_KEY = "10cda367edadc4cd8bad61a4d17cb495"; // <-- paste your TMDB API Read Access key/v3 key here

  const BASE_URL = "https://api.themoviedb.org/3";
  const IMG_BASE = "https://image.tmdb.org/t/p";

  // Simple in-memory cache so we don't refetch the same endpoint twice
  // per session (homepage rows, repeated searches, etc.)
  const cache = new Map();

  function hasKey() {
    return Boolean(API_KEY && API_KEY.trim().length > 0);
  }

  /**
   * Core fetch wrapper. Returns parsed JSON or throws a typed error
   * that callers can check via err.code.
   */
  async function request(endpoint, params = {}) {
    if (!hasKey()) {
      const err = new Error("TMDB_NO_KEY");
      err.code = "NO_KEY";
      throw err;
    }

    const query = new URLSearchParams({ api_key: API_KEY, ...params });
    const url = `${BASE_URL}${endpoint}?${query.toString()}`;

    if (cache.has(url)) {
      return cache.get(url);
    }

    let res;
    try {
      res = await fetch(url);
    } catch (networkErr) {
      const err = new Error("TMDB_NETWORK_ERROR");
      err.code = "NETWORK";
      throw err;
    }

    if (!res.ok) {
      const err = new Error(`TMDB_HTTP_${res.status}`);
      err.code = "HTTP";
      err.status = res.status;
      throw err;
    }

    const data = await res.json();
    cache.set(url, data);
    return data;
  }

  /* ---------------------------- Image helpers ---------------------------- */

  function posterUrl(path, size = "w342") {
    if (!path) return "assets/images/poster-placeholder.svg";
    return `${IMG_BASE}/${size}${path}`;
  }

  function backdropUrl(path, size = "w1280") {
    if (!path) return "assets/images/backdrop-placeholder.svg";
    return `${IMG_BASE}/${size}${path}`;
  }

  /* ----------------------------- Endpoints ------------------------------- */

  const trending = () => request("/trending/movie/week");
  const topRated = () => request("/movie/top_rated");
  const nowPlaying = () => request("/movie/now_playing");
  const popular = () => request("/movie/popular");

  const byGenre = (genreId) =>
    request("/discover/movie", { with_genres: genreId, sort_by: "popularity.desc" });

  const genreList = () => request("/genre/movie/list");

  const search = (query, page = 1) =>
    request("/search/movie", { query, page, include_adult: false });

  const movieDetails = (id) =>
    request(`/movie/${id}`, { append_to_response: "credits,similar,watch/providers" });

  const moviesByIds = async (ids) => {
    // TMDB has no "get many by id" endpoint, so we fetch in parallel.
    // Failures for individual ids are swallowed so one bad id doesn't
    // break an entire curated row.
    const results = await Promise.allSettled(ids.map((id) => request(`/movie/${id}`)));
    return results
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);
  };

  return {
    hasKey,
    request,
    posterUrl,
    backdropUrl,
    trending,
    topRated,
    nowPlaying,
    popular,
    byGenre,
    genreList,
    search,
    movieDetails,
    moviesByIds,
  };
})();
