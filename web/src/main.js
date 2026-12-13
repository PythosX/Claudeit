import "./styles/app.css";
import {
  brandMarkSvg,
  escapeHtml,
  renderConnectionStrip,
  showToast,
} from "./components/ui.js";
import { ApiError, apiRequest, clearAuthTokens, setAuthTokens } from "./lib/api.js";
import { saveDeviceId } from "./lib/device.js";
import { RealtimeClient } from "./lib/ws.js";
import { renderAccountsPage } from "./pages/accounts.js";
import { renderActivityPage } from "./pages/activity.js";
import { renderAutoswitchPage } from "./pages/autoswitch.js";
import { renderDevicesPage } from "./pages/devices.js";
import { renderLoginPage } from "./pages/login.js";
import { renderOverviewPage } from "./pages/overview.js";
import { renderSettingsPage } from "./pages/settings.js";
import { renderSyncPage } from "./pages/sync.js";

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "accounts", label: "Accounts" },
  { id: "autoswitch", label: "Auto-Switch" },
  { id: "sync", label: "Synchronization" },
  { id: "devices", label: "Devices" },
  { id: "activity", label: "Activity" },
  { id: "settings", label: "Settings" },
];

const state = {
  user: null,
  health: null,
  connections: {},
  dashboard: null,
  sync: null,
  syncConflict: null,
  devices: null,
  activity: null,
  activityCategory: "",
  settings: null,
  page: "overview",
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  wsState: "disconnected",
  loginError: "",
};

const root = document.querySelector("#app");

const wsClient = new RealtimeClient({
  onStateChange: (wsState) => {
    state.wsState = wsState;
    if (state.user) renderConnectionHeader();
  },
  onEvent: async (msg) => {
    if (!state.user) return;
    if (msg.type === "connection_status") {
      state.connections = msg.data || state.connections;
      renderConnectionHeader();
      return;
    }
    if (msg.type === "active_account_changed" || msg.type === "account_updated" || msg.type === "usage_updated") {
      await loadDashboard();
      if (state.page === "overview" || state.page === "accounts") renderPage();
    } else if (msg.type === "autoswitch_status" || msg.type === "autoswitch_event") {
      await loadDashboard();
      if (state.page === "autoswitch" || state.page === "overview") renderPage();
    } else if (msg.type === "sync_updated") {
      await loadSync();
      if (state.page === "sync" || state.page === "overview") renderPage();
    } else if (msg.type === "device_revoked") {
      await loadDevices();
      if (state.page === "devices") renderPage();
    }
  },
});

async function bootstrap() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/service-worker.js").catch(() => {});
  }
  window.addEventListener("online", () => state.user && renderConnectionHeader());
  window.addEventListener("offline", () => state.user && renderConnectionHeader());

  try {
    state.health = await apiRequest("/api/v1/health");
    state.connections = state.health.connections || {};
  } catch {
    state.health = { connections: { api_connected: false, host_connected: false } };
  }

  try {
    const me = await apiRequest("/api/v1/auth/me");
    state.user = me.user;
    state.connections = me.connections || state.connections;
    await loadDashboard();
    wsClient.connect();
  } catch {
    state.user = null;
  }

  render();
}

async function handleLogin(payload) {
  state.loginError = "";
  try {
    const res = await apiRequest("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setAuthTokens({ accessToken: res.access_token, csrfToken: res.csrf_token });
    if (res.device?.id) saveDeviceId(res.device.id);
    state.user = res.user;
    state.connections = res.connections || {};
    state.sync = res.sync || null;
    await loadDashboard();
    wsClient.connect();
    render();
    showToast("Signed in to Claudeit", "ok");
  } catch (err) {
    state.loginError = err.message || "Sign in failed";
    render();
  }
}

async function handleLogout() {
  try {
    await apiRequest("/api/v1/auth/logout", { method: "POST" });
  } catch {
    // Ignore errors during sign out
  }
  wsClient.disconnect();
  clearAuthTokens();
  state.user = null;
  state.dashboard = null;
  render();
}

async function loadDashboard() {
  try {
    const data = await apiRequest("/api/v1/dashboard");
    state.dashboard = data;
    state.connections = data.connections || state.connections;
    state.sync = data.sync || state.sync;
  } catch (err) {
    if (err.status === 401) {
      await handleLogout();
      return;
    }
    if (err.status === 0) {
      state.connections = { ...state.connections, api_connected: false, host_connected: false };
      renderConnectionHeader();
    }
  }
}

async function loadSync() {
  state.sync = await apiRequest("/api/v1/sync/status");
}

async function loadDevices() {
  const res = await apiRequest("/api/v1/devices");
  state.devices = res.devices || [];
  if (state.page === "devices") renderPage();
}

async function loadActivity(category = "") {
  state.activityCategory = category;
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  state.activity = await apiRequest(`/api/v1/activity${qs}`);
  if (state.page === "activity") renderPage();
}

async function loadSettings() {
  state.settings = await apiRequest("/api/v1/settings");
  if (state.page === "settings") renderPage();
}

const actions = {
  async navigate(page) {
    state.page = page;
    state.mobileMenuOpen = false;
    render();
    if (page === "sync") await loadSync().then(() => renderPage());
    if (page === "devices") await loadDevices();
    if (page === "activity") await loadActivity(state.activityCategory);
    if (page === "settings") await loadSettings();
  },
  async refreshUsage() {
    try {
      await apiRequest("/api/v1/dashboard/usage?refresh=true");
      await loadDashboard();
      renderPage();
      showToast("Usage snapshot updated", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async switchAccount(id) {
    try {
      await apiRequest(`/api/v1/accounts/${encodeURIComponent(id)}/switch`, {
        method: "POST",
        body: JSON.stringify({ force: false }),
      });
      await loadDashboard();
      renderPage();
      showToast(`Switched active account to #${id}`, "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async toggleAccountDisabled(id, disable) {
    try {
      await apiRequest(
        `/api/v1/accounts/${encodeURIComponent(id)}/${disable ? "disable" : "enable"}`,
        { method: "POST" }
      );
      await loadDashboard();
      renderPage();
      showToast(`Account #${id} ${disable ? "disabled" : "enabled"}`, "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async updateAccountPolicy(id, payload) {
    try {
      await apiRequest(`/api/v1/accounts/${encodeURIComponent(id)}/settings`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      await loadDashboard();
      renderPage();
      showToast(`Updated policy for account #${id}`, "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async startAutoswitch() {
    try {
      await apiRequest("/api/v1/autoswitch/start", { method: "POST" });
      await loadDashboard();
      renderPage();
      showToast("Automatic management started", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async stopAutoswitch() {
    try {
      await apiRequest("/api/v1/autoswitch/stop", { method: "POST" });
      await loadDashboard();
      renderPage();
      showToast("Automatic management stopped", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async saveAutoswitchSettings(payload) {
    try {
      await apiRequest("/api/v1/autoswitch/settings", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      await loadDashboard();
      renderPage();
      showToast("Auto-switch policy saved", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async syncPull() {
    try {
      state.sync = await apiRequest("/api/v1/sync/pull", { method: "POST" });
      state.syncConflict = null;
      renderPage();
      showToast("Pulled latest cloud state", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  async syncPush() {
    try {
      const baseVersion = state.sync?.version || 1;
      state.sync = await apiRequest("/api/v1/sync/push", {
        method: "POST",
        body: JSON.stringify({
          base_version: baseVersion,
          idempotency_key: `manual-${Date.now()}`,
        }),
      });
      state.syncConflict = null;
      renderPage();
      showToast("Pushed state to cloud", "ok");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        state.syncConflict = err.detail;
        renderPage();
        showToast("Sync conflict detected", "err");
        return;
      }
      showToast(err.message, "err");
    }
  },
  async resolveSync(strategy) {
    try {
      state.sync = await apiRequest("/api/v1/sync/resolve", {
        method: "POST",
        body: JSON.stringify({ strategy }),
      });
      state.syncConflict = null;
      renderPage();
      showToast("Sync conflict resolved", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  loadDevices,
  async revokeDevice(id) {
    try {
      await apiRequest(`/api/v1/devices/${encodeURIComponent(id)}`, { method: "DELETE" });
      await loadDevices();
      showToast("Device access revoked", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
  loadActivity,
  async saveSettings(payload) {
    try {
      state.settings = await apiRequest("/api/v1/settings", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      renderPage();
      showToast("Settings saved & synchronized", "ok");
    } catch (err) {
      showToast(err.message, "err");
    }
  },
};

function renderConnectionHeader() {
  const host = document.querySelector("#connection-strip-host");
  if (host) {
    host.innerHTML = renderConnectionStrip(state);
  }
}

function renderPage() {
  const main = document.querySelector("#page-content");
  if (!main) return;
  if (state.page === "overview") renderOverviewPage(main, state, actions);
  else if (state.page === "accounts") renderAccountsPage(main, state, actions);
  else if (state.page === "autoswitch") renderAutoswitchPage(main, state, actions);
  else if (state.page === "sync") renderSyncPage(main, state, actions);
  else if (state.page === "devices") renderDevicesPage(main, state, actions);
  else if (state.page === "activity") renderActivityPage(main, state, actions);
  else if (state.page === "settings") renderSettingsPage(main, state, actions);
}

function render() {
  if (!state.user) {
    renderLoginPage(root, {
      health: state.health,
      onLogin: handleLogin,
      error: state.loginError,
    });
    return;
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === state.page) || NAV_ITEMS[0];

  root.innerHTML = `
    <div class="app-shell">
      <div class="drawer-backdrop ${state.mobileMenuOpen ? "open" : ""}" id="drawer-backdrop"></div>
      <aside class="sidebar ${state.sidebarCollapsed ? "collapsed" : ""} ${state.mobileMenuOpen ? "mobile-open" : ""}">
        <div class="sidebar-header">
          <div class="brand-lockup">
            ${brandMarkSvg(24)}
            <div class="brand-text-group">
              <div class="brand-title">Claudeit</div>
            </div>
          </div>
          <button class="icon-btn desktop-only" id="toggle-sidebar" title="Toggle sidebar" aria-label="Toggle sidebar">
            <span aria-hidden="true">⇄</span>
          </button>
        </div>

        <nav class="nav-list" aria-label="Primary navigation">
          ${NAV_ITEMS.map(
            (item) => `
            <button class="nav-item ${state.page === item.id ? "active" : ""}" data-page="${item.id}">
              <span class="nav-label">${escapeHtml(item.label)}</span>
            </button>`
          ).join("")}
        </nav>

        <div class="sidebar-footer">
          <div class="sidebar-footer-text card-subtitle" style="padding:0 6px; overflow:hidden; text-overflow:ellipsis;">
            ${escapeHtml(state.user.email)}
          </div>
          <button class="nav-item" id="logout-btn">
            <span class="nav-label">Sign out</span>
          </button>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="topbar">
          <div class="topbar-left">
            <button class="icon-btn mobile-only" id="open-mobile-nav" aria-label="Open menu">☰</button>
            <h1 class="page-title">${escapeHtml(currentNav.label)}</h1>
          </div>
          <div class="topbar-right">
            <button class="btn btn-sm" id="sync-now-btn">Sync</button>
          </div>
        </header>

        <main class="content">
          <div id="connection-strip-host">${renderConnectionStrip(state)}</div>
          <div id="page-content" style="display:flex; flex-direction:column; gap:18px;"></div>
        </main>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => actions.navigate(btn.getAttribute("data-page")));
  });
  root.querySelector("#toggle-sidebar")?.addEventListener("click", () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    render();
  });
  root.querySelector("#open-mobile-nav")?.addEventListener("click", () => {
    state.mobileMenuOpen = true;
    render();
  });
  root.querySelector("#drawer-backdrop")?.addEventListener("click", () => {
    state.mobileMenuOpen = false;
    render();
  });
  root.querySelector("#logout-btn")?.addEventListener("click", handleLogout);
  root.querySelector("#sync-now-btn")?.addEventListener("click", () => actions.syncPull());

  renderPage();
}

bootstrap();
