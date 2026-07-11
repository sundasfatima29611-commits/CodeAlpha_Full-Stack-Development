// Trendora — low-level fetch wrapper + auth token storage for the real backend.
// Every other js/*.js file that talks to the API goes through apiFetch() here,
// rather than calling fetch() directly, so auth headers/error handling/base URL
// stay in exactly one place.

// ⚠️ DEPLOYMENT: set this to your deployed backend's URL (e.g. the Render
// service URL + "/api") before deploying the frontend. The frontend and
// backend are deployed to different hosts/domains (e.g. Netlify + Render),
// so a relative "/api" path will NOT reach the backend in production —
// see DEPLOYMENT.md.
const PRODUCTION_API_BASE_URL = 'https://REPLACE-WITH-YOUR-RENDER-URL.onrender.com/api';

const API_BASE_URL =
  window.TRENDORA_API_BASE_URL ||
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5001/api'
    : PRODUCTION_API_BASE_URL);

const TOKEN_KEY = 'trendora-token';
const USER_KEY = 'trendora-user';

function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (e) {
    return null;
  }
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function setSession(authResponse) {
  try {
    const { token, ...user } = authResponse;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (e) {
    // Storage unavailable (private mode) — session just won't persist.
  }
}

function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch (e) {
    // no-op
  }
}

function isLoggedIn() {
  return Boolean(getToken());
}

// Thin wrapper around fetch(): prefixes API_BASE_URL, attaches the Bearer
// token when present, JSON-encodes a plain object body, and throws a real
// Error (with the server's message) on any non-2xx response.
async function apiFetch(path, { method = 'GET', body, headers = {} } = {}) {
  const token = getToken();
  const finalHeaders = { ...headers };
  let finalBody = body;

  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
    finalBody = JSON.stringify(body);
  }
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { method, headers: finalHeaders, body: finalBody });
  } catch (networkErr) {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    // 401 on an authenticated request almost always means an expired/invalid
    // token — clear it so the UI doesn't keep presenting a broken "logged in" state.
    if (response.status === 401) clearSession();
    throw new Error((data && data.message) || `Request failed (${response.status})`);
  }

  return data;
}

// Escapes text before it's interpolated into an innerHTML template literal.
// Needed anywhere free-text user input (names, addresses, review comments)
// gets rendered back — without this, a user typing e.g. <img src=x onerror=...>
// into an address field would have it execute the next time that address list
// re-renders. Product names/descriptions come from our own seeded catalog
// (not user-submitted), but every file escapes consistently rather than
// trying to track which fields are "safe" today and which might not stay that way.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}
