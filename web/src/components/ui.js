export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function brandMarkSvg(size = 24) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <rect width="64" height="64" rx="14" fill="#141414" stroke="#292929" stroke-width="2"/>
    <path d="M22 22C17.5817 22 14 25.5817 14 30V34C14 38.4183 17.5817 42 22 42H26" stroke="#F5F5F5" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M42 22C46.4183 22 50 25.5817 50 30V34C50 38.4183 46.4183 42 42 42H38" stroke="#A1A1AA" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="4.5" fill="#F5F5F5"/>
  </svg>`;
}

export function renderConnectionStrip(state) {
  const c = state.connections || {};
  const browserOnline = navigator.onLine;
  const wsConnected = state.wsState === "connected";

  const items = [
    {
      label: "Browser",
      status: browserOnline ? (wsConnected ? "ok" : "warn") : "err",
      text: browserOnline ? (wsConnected ? "Live" : "Polling") : "Offline",
    },
    {
      label: "API",
      status: c.api_connected ? "ok" : "err",
      text: c.api_connected ? "Connected" : "Unavailable",
    },
    {
      label: "Central Host",
      status: c.host_connected ? "ok" : "err",
      text: c.host_connected ? "Connected" : "Disconnected",
    },
    {
      label: "Engine Init",
      status: c.engine_initialized ? "ok" : "err",
      text: c.engine_initialized ? "Initialized" : "Not initialized",
    },
    {
      label: "Engine Op",
      status: c.engine_operational ? "ok" : "err",
      text: c.engine_operational ? "Operational" : "Unavailable",
    },
    {
      label: "Cloud Sync",
      status: c.sync_connected ? "ok" : "warn",
      text: c.sync_connected ? "Connected" : "Local only",
    },
  ];

  return `<div class="status-strip" aria-label="System connection states">
    ${items
      .map(
        (item) => `
      <span class="status-pill" title="${escapeHtml(item.label)}: ${escapeHtml(item.text)}">
        <span class="dot ${item.status}"></span>
        <span>${escapeHtml(item.label)}: <strong>${escapeHtml(item.text)}</strong></span>
      </span>`
      )
      .join("")}
  </div>`;
}

function barTone(pct) {
  if (pct >= 90) return "err";
  if (pct >= 75) return "warn";
  return "";
}

function renderSingleWindow(label, win) {
  if (!win) return "";
  const pct = win.pct == null ? null : Math.min(100, Math.max(0, Number(win.pct)));
  const resetText = [win.countdown, win.clock].filter(Boolean).join(" · ");
  return `
    <div class="usage-row">
      <div class="usage-meta">
        <span>${escapeHtml(label)}</span>
        <span>${pct === null ? "—" : `${pct.toFixed(1)}%`}${resetText ? ` · ${escapeHtml(resetText)}` : ""}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill ${pct !== null ? barTone(pct) : ""}" style="width: ${pct ?? 0}%"></div>
      </div>
    </div>`;
}

export function renderUsageBars(account) {
  const status = account.usage_status || "unavailable";
  const usage = account.usage;
  if (!usage || status !== "ok") {
    const labelMap = {
      token_expired: "Token expired",
      relogin_required: "Re-login required",
      api_key: "API key account (no subscription quota)",
      keychain_unavailable: "Keychain unavailable",
      foreign_credential: "Foreign credential detected",
      no_credentials: "No stored credentials",
      unavailable: "Usage unavailable",
    };
    const cls = status === "api_key" ? "" : "warn";
    return `<div style="margin-top:10px;"><span class="badge ${cls}">${escapeHtml(labelMap[status] || status)}</span></div>`;
  }

  let html = "";
  if (usage.fiveHour) html += renderSingleWindow("5-hour window", usage.fiveHour);
  if (usage.sevenDay) html += renderSingleWindow("7-day window", usage.sevenDay);
  if (Array.isArray(usage.scoped)) {
    for (const w of usage.scoped) {
      html += renderSingleWindow(`${w.name} (7d)`, w);
    }
  }
  return html || `<div class="card-subtitle" style="margin-top:8px;">No usage windows reported</div>`;
}

export function showToast(message, tone = "info") {
  let stack = document.querySelector(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = "toast";
  if (tone === "err") el.style.borderColor = "#3f2222";
  if (tone === "ok") el.style.borderColor = "#1f3b2a";
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

export function confirmDialog({ title, message, confirmLabel = "Confirm", danger = false }) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h3 class="card-title" style="font-size:16px; margin-bottom:8px;">${escapeHtml(title)}</h3>
        <p class="card-subtitle" style="font-size:13px; line-height:1.5; margin:0;">${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button type="button" class="btn" data-cancel>Cancel</button>
          <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" data-confirm>${escapeHtml(confirmLabel)}</button>
        </div>
      </div>`;
    const cleanup = (val) => {
      backdrop.remove();
      resolve(val);
    };
    backdrop.querySelector("[data-cancel]").addEventListener("click", () => cleanup(false));
    backdrop.querySelector("[data-confirm]").addEventListener("click", () => cleanup(true));
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) cleanup(false);
    });
    document.body.appendChild(backdrop);
  });
}
