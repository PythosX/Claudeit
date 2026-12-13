const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function getCookie(name) {
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : "";
}

let memoryAccessToken = "";
let memoryCsrfToken = "";

export function setAuthTokens({ accessToken, csrfToken }) {
  if (accessToken) memoryAccessToken = accessToken;
  if (csrfToken) memoryCsrfToken = csrfToken;
}

export function clearAuthTokens() {
  memoryAccessToken = "";
  memoryCsrfToken = "";
}

export function getWsToken() {
  return memoryAccessToken;
}

export function getApiBase() {
  return API_BASE;
}

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (memoryAccessToken) {
    headers["Authorization"] = `Bearer ${memoryAccessToken}`;
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = memoryCsrfToken || getCookie("claudeit_csrf");
    if (csrf) {
      headers["X-CSRF-Token"] = csrf;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers,
      credentials: "include",
    });
  } catch (err) {
    throw new ApiError("Central host is unreachable", 0, {
      code: "network_error",
      message: err?.message || "Network error",
    });
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const detail = data?.detail || data || {};
    const msg =
      typeof detail === "string"
        ? detail
        : detail.message || `Request failed (${response.status})`;
    throw new ApiError(msg, response.status, detail);
  }

  return data;
}
