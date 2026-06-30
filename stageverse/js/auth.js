/* ==========================================================================
   auth.js — localStorage-backed authentication and genre preferences.
   No backend. Users are stored as a JSON array under "stageverse_users".
   The active session is stored under "stageverse_session".
   ========================================================================== */

const Auth = (() => {
  const USERS_KEY = "stageverse_users";
  const SESSION_KEY = "stageverse_session";

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  // NOTE: This is a client-only demo app with no backend, so passwords are
  // hashed with a basic non-cryptographic hash purely to avoid storing raw
  // plaintext in localStorage. This is NOT secure and must never be used
  // for an app with real user data / a real backend.
  function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      hash = (hash << 5) - hash + password.charCodeAt(i);
      hash |= 0;
    }
    return String(hash);
  }

  function signup({ name, email, password, genres }) {
    const users = getUsers();
    const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return { ok: false, error: "An account with this email already exists." };
    }

    const user = {
      id: `user_${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: hashPassword(password),
      genres: genres || [],
      watchlist: [],
      createdAt: new Date().toISOString(),
    };

    users.push(user);
    saveUsers(users);
    setSession(user.id);
    return { ok: true, user };
  }

  function login({ email, password }) {
    const users = getUsers();
    const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!user) {
      return { ok: false, error: "No account found with this email." };
    }
    if (user.passwordHash !== hashPassword(password)) {
      return { ok: false, error: "Incorrect password." };
    }

    setSession(user.id);
    return { ok: true, user };
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  function setSession(userId) {
    localStorage.setItem(SESSION_KEY, userId);
  }

  function getCurrentUser() {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const users = getUsers();
    return users.find((u) => u.id === userId) || null;
  }

  function isLoggedIn() {
    return Boolean(getCurrentUser());
  }

  function updateCurrentUser(updates) {
    const userId = localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const users = getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;

    users[idx] = { ...users[idx], ...updates };
    saveUsers(users);
    return users[idx];
  }

  /**
   * Guards a page that requires login. Call at the top of any protected page.
   * Redirects to login.html (preserving where they came from) if not logged in.
   */
  function requireAuth() {
    if (!isLoggedIn()) {
      const redirectTo = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `login.html?redirect=${redirectTo}`;
    }
  }

  return {
    signup,
    login,
    logout,
    getCurrentUser,
    isLoggedIn,
    updateCurrentUser,
    requireAuth,
  };
})();
