/* ==========================================================================
   watchlist.js — Per-user watchlist stored inside the user record in
   localStorage (via Auth.updateCurrentUser). Falls back to a guest
   watchlist key if no one is logged in, so the feature still feels usable
   before signup, and merges into the account on first login.
   ========================================================================== */

const Watchlist = (() => {
  const GUEST_KEY = "stageverse_guest_watchlist";

  function getGuestList() {
    try {
      return JSON.parse(localStorage.getItem(GUEST_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveGuestList(list) {
    localStorage.setItem(GUEST_KEY, JSON.stringify(list));
  }

  function getList() {
    const user = Auth.getCurrentUser();
    if (user) return user.watchlist || [];
    return getGuestList();
  }

  function isSaved(movieId) {
    return getList().some((m) => m.id === movieId);
  }

  function add(movie) {
    const entry = {
      id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date,
      addedAt: new Date().toISOString(),
    };

    const user = Auth.getCurrentUser();
    if (user) {
      const list = user.watchlist || [];
      if (list.some((m) => m.id === movie.id)) return;
      Auth.updateCurrentUser({ watchlist: [...list, entry] });
    } else {
      const list = getGuestList();
      if (list.some((m) => m.id === movie.id)) return;
      saveGuestList([...list, entry]);
    }
  }

  function remove(movieId) {
    const user = Auth.getCurrentUser();
    if (user) {
      const list = (user.watchlist || []).filter((m) => m.id !== movieId);
      Auth.updateCurrentUser({ watchlist: list });
    } else {
      saveGuestList(getGuestList().filter((m) => m.id !== movieId));
    }
  }

  function toggle(movie) {
    if (isSaved(movie.id)) {
      remove(movie.id);
      return false; // now removed
    }
    add(movie);
    return true; // now added
  }

  /**
   * Call this right after a successful login/signup to fold any
   * guest-session watchlist additions into the now-active account.
   */
  function mergeGuestListIntoUser() {
    const guestList = getGuestList();
    if (guestList.length === 0) return;

    const user = Auth.getCurrentUser();
    if (!user) return;

    const existingIds = new Set((user.watchlist || []).map((m) => m.id));
    const merged = [...(user.watchlist || [])];
    guestList.forEach((m) => {
      if (!existingIds.has(m.id)) merged.push(m);
    });

    Auth.updateCurrentUser({ watchlist: merged });
    localStorage.removeItem(GUEST_KEY);
  }

  return { getList, isSaved, add, remove, toggle, mergeGuestListIntoUser };
})();
