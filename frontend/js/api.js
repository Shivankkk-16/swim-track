/**
 * SwimTrack API Client & Shared UI Helpers
 */
(function (global) {
  "use strict";

  const TOKEN_KEY = "swimtrack_token";
  const USER_KEY = "swimtrack_user";

  const DEV_STATIC_PORTS = new Set(["5500", "3000", "5173", "4173"]);
  const API_BASE =
    global.location.protocol === "file:" || DEV_STATIC_PORTS.has(global.location.port)
      ? "http://127.0.0.1:8000"
      : "";

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (_err) {
      return null;
    }
  }

  function setAuth(authData) {
    if (authData && authData.token) {
      localStorage.setItem(TOKEN_KEY, authData.token);
    }
    if (authData) {
      localStorage.setItem(
        USER_KEY,
        JSON.stringify({
          userId: authData.userId,
          fullName: authData.fullName,
          username: authData.username,
          email: authData.email,
        })
      );
    }
  }

  function updateStoredUser(partial) {
    const current = getUser() || {};
    localStorage.setItem(USER_KEY, JSON.stringify({ ...current, ...partial }));
  }

  function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async function apiRequest(path, options = {}) {
    const {
      method = "GET",
      body = undefined,
      headers = {},
      skipAuthRedirect = false,
    } = options;

    const requestHeaders = { ...headers };
    const token = getToken();
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }

    const fetchOptions = {
      method,
      headers: requestHeaders,
    };

    if (body !== undefined) {
      requestHeaders["Content-Type"] = "application/json";
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}${path}`, fetchOptions);
    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await response.json().catch(() => null);
    } else {
      const text = await response.text().catch(() => "");
      data = text ? { message: text } : null;
    }

    if (response.status === 401 && !skipAuthRedirect) {
      clearAuth();
      if (!global.location.pathname.endsWith("login.html")) {
        global.location.href = "login.html";
      }
      throw new Error((data && (data.message || data.detail)) || "Session expired. Please log in again.");
    }

    if (!response.ok) {
      const errorMessage =
        (data && (data.message || data.detail)) || `Request failed (${response.status})`;
      const err = new Error(errorMessage);
      err.status = response.status;
      err.errors = data && data.errors ? data.errors : null;
      throw err;
    }

    return data;
  }

  function showAlert(elementId, message, type = "danger") {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.className = `alert alert-${type}`;
    el.textContent = message;
    el.classList.remove("d-none");
  }

  function hideAlert(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.classList.add("d-none");
    el.textContent = "";
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNumber(num) {
    if (num === null || num === undefined || Number.isNaN(Number(num))) return "0";
    return Number(num).toLocaleString();
  }

  function formatDuration(minutes) {
    const mins = Math.max(0, Number(minutes) || 0);
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return `${hrs}h ${rem}m`;
  }

  function todayIso() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function styleBadgeClass(style) {
    switch (style) {
      case "Freestyle":
        return "badge-aqua";
      case "Backstroke":
      case "Individual Medley":
        return "badge-navy";
      case "Breaststroke":
        return "text-bg-light border";
      case "Butterfly":
        return "badge-aqua";
      default:
        return "badge-navy";
    }
  }

  global.SwimTrackAPI = {
    API_BASE,
    getToken,
    getUser,
    setAuth,
    updateStoredUser,
    clearAuth,
    apiRequest,
    showAlert,
    hideAlert,
    escapeHtml,
    formatNumber,
    formatDuration,
    todayIso,
    styleBadgeClass,
  };
})(window);
