// Shared API client for the GreenBasket Express backend.
// Every authenticated request carries a short-lived JWT minted by
// /api/auth/token for the current Better Auth session. The backend verifies
// the token signature, the session and the user's real role on every call.

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const TOKEN_ENDPOINT = "/api/auth/token";
const TOKEN_REFRESH_MARGIN_MS = 60 * 1000;

let cachedToken = "";
let cachedTokenExpiresAt = 0;
let tokenRequest = null;

export class ApiAuthError extends Error {
  constructor(message, status = 401) {
    super(message);
    this.name = "ApiAuthError";
    this.status = status;
  }
}

const buildUrl = (path) => {
  const value = String(path || "");
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_URL}${value.startsWith("/") ? value : `/${value}`}`;
};

const withAuthHeader = (headersInit, token) => {
  const headers = new Headers(headersInit || undefined);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
};

export const clearJwtToken = () => {
  cachedToken = "";
  cachedTokenExpiresAt = 0;
  tokenRequest = null;
};

// Fetches (and caches in memory) the JWT for the current browser session.
export const getJwtToken = async ({ forceRefresh = false } = {}) => {
  if (
    !forceRefresh &&
    cachedToken &&
    Date.now() < cachedTokenExpiresAt - TOKEN_REFRESH_MARGIN_MS
  ) {
    return cachedToken;
  }

  if (!forceRefresh && tokenRequest) return tokenRequest;

  const request = (async () => {
    let response;

    try {
      response = await fetch(TOKEN_ENDPOINT, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
    } catch {
      throw new ApiAuthError(
        "Could not reach the server. Please check your connection and try again.",
        0
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data?.token) {
      throw new ApiAuthError(
        data?.message || "Please sign in to continue.",
        response.status || 401
      );
    }

    const expiresAt =
      Number(data.expiresAt) ||
      Date.now() + (Number(data.expiresIn) || 15 * 60) * 1000;

    cachedToken = data.token;
    cachedTokenExpiresAt = expiresAt;

    return cachedToken;
  })();

  tokenRequest = request;

  try {
    return await request;
  } finally {
    if (tokenRequest === request) tokenRequest = null;
  }
};

export const redirectToSignIn = (redirectPath = "") => {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/sign-in") return;

  const current = `${window.location.pathname}${window.location.search}`;
  const fallback = window.location.pathname.startsWith("/dashboard")
    ? current
    : "/dashboard";
  const target = String(redirectPath || fallback);
  const safeTarget = target.startsWith("/") && !target.startsWith("//")
    ? target
    : "/dashboard";

  // Full-page navigation clears any stale client state; the proxy then sends
  // signed-in users straight back to the requested page.
  window.location.replace(
    `${window.location.origin}/sign-in?redirect=${encodeURIComponent(safeTarget)}`
  );
};

// Drop-in replacement for fetch() on protected API routes: attaches the JWT,
// retries once with a freshly minted token after a 401, and sends the user to
// sign-in (returning to the current page afterwards) if the session is gone.
export const apiFetch = async (path, options = {}) => {
  const {
    auth = true,
    redirectOnAuthFailure = true,
    ...fetchOptions
  } = options;
  const url = buildUrl(path);

  if (!auth) return fetch(url, fetchOptions);

  let token;

  try {
    token = await getJwtToken();
  } catch (error) {
    if (redirectOnAuthFailure && typeof window !== "undefined") {
      if (window.location.pathname.startsWith("/dashboard")) {
        redirectToSignIn();
      }
    }
    throw error;
  }

  let response = await fetch(url, {
    ...fetchOptions,
    headers: withAuthHeader(fetchOptions.headers, token),
  });

  if (response.status !== 401) return response;

  // The token may have expired or the role may have changed: mint a fresh one
  // from the still-valid session and retry the request once.
  let freshToken = "";

  try {
    freshToken = await getJwtToken({ forceRefresh: true });
  } catch {
    clearJwtToken();
  }

  if (freshToken) {
    response = await fetch(url, {
      ...fetchOptions,
      headers: withAuthHeader(fetchOptions.headers, freshToken),
    });
  }

  if (response.status === 401) {
    clearJwtToken();
    if (redirectOnAuthFailure && typeof window !== "undefined") {
      if (window.location.pathname.startsWith("/dashboard")) {
        redirectToSignIn();
      }
    }
  }

  return response;
};

// For uploads that happen before sign-in (the sign-up profile photo). Sends the
// JWT when a session exists, silently skips it when there is none, and retries
// once with a fresh token if an expired one was rejected.
export const apiFetchOptionalAuth = async (path, options = {}) => {
  const url = buildUrl(path);
  let token = "";

  try {
    token = await getJwtToken();
  } catch {
    clearJwtToken();
  }

  let response = await fetch(url, {
    ...options,
    headers: withAuthHeader(options.headers, token),
  });

  if (response.status !== 401 || !token) return response;

  let freshToken = "";

  try {
    freshToken = await getJwtToken({ forceRefresh: true });
  } catch {
    clearJwtToken();
  }

  if (!freshToken) return response;

  response = await fetch(url, {
    ...options,
    headers: withAuthHeader(options.headers, freshToken),
  });

  return response;
};
