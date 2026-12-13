import { escapeHtml } from "../components/ui.js";

export function renderSettingsPage(container, state, actions) {
  const appSettings = state.settings?.application?.items || [];
  const userPrefs = state.settings?.user_preferences || {
    theme: "dark",
    notifications_enabled: true,
    compact_mode: false,
  };

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Dashboard Preferences</h2>
            <div class="card-subtitle">Synchronized across all your signed-in browsers</div>
          </div>
        </div>
        <form id="user-prefs-form">
          <div class="field">
            <label for="pref-theme">Interface theme</label>
            <select id="pref-theme" class="select">
              <option value="dark" ${userPrefs.theme === "dark" ? "selected" : ""}>Black / Charcoal (Default)</option>
            </select>
          </div>
          <div class="field">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input id="pref-notify" type="checkbox" ${userPrefs.notifications_enabled ? "checked" : ""} />
              <span>Enable real-time event toast notifications</span>
            </label>
          </div>
          <div class="field">
            <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
              <input id="pref-compact" type="checkbox" ${userPrefs.compact_mode ? "checked" : ""} />
              <span>Compact spacing mode</span>
            </label>
          </div>
          <button type="submit" class="btn btn-primary">Save & Sync Preferences</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Security & Host Isolation</h2>
            <div class="card-subtitle">Central host architecture guarantees</div>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; font-size:13px; color:var(--text-secondary);">
          <div>• Raw Claude OAuth tokens and credentials stay exclusively on the central host.</div>
          <div>• Browser sessions use HttpOnly cookies with double-submit CSRF protection.</div>
          <div>• Revoking any device immediately blocks its API & WebSocket access.</div>
          <div>• Sync version: <strong>v${escapeHtml(state.settings?.sync_version ?? 1)}</strong></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Central Claude Swap Configuration</h2>
          <div class="card-subtitle">Directly backed by <code>settings.json</code> on the central host</div>
        </div>
      </div>
      <form id="app-settings-form">
        <div class="grid-2">
          ${appSettings
            .map((item) => renderSettingControl(item))
            .join("")}
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top:8px;">Apply Host Settings</button>
      </form>
    </div>
  `;

  container.querySelector("#user-prefs-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await actions.saveSettings({
      user_preferences: {
        theme: container.querySelector("#pref-theme").value,
        notifications_enabled: container.querySelector("#pref-notify").checked,
        compact_mode: container.querySelector("#pref-compact").checked,
      },
      values: {},
    });
  });

  container.querySelector("#app-settings-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const values = {};
    for (const item of appSettings) {
      const el = container.querySelector(`[data-setting-key="${CSS.escape(item.key)}"]`);
      if (!el) continue;
      if (item.kind === "bool") {
        values[item.key] = el.checked ? "true" : "false";
      } else {
        const val = el.value.trim();
        if (val !== "" && String(val) !== String(item.value ?? "")) {
          values[item.key] = val;
        }
      }
    }
    await actions.saveSettings({ values });
  });
}

function renderSettingControl(item) {
  const id = `set-${item.key.replace(/\./g, "-")}`;
  if (item.kind === "bool") {
    return `
      <div class="field">
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; color:var(--text-primary);">
          <input id="${id}" data-setting-key="${escapeHtml(item.key)}" type="checkbox" ${item.value ? "checked" : ""} />
          <span>${escapeHtml(item.key)}</span>
        </label>
        <div class="card-subtitle">${escapeHtml(item.help)}</div>
      </div>`;
  }
  if (item.kind === "choice") {
    return `
      <div class="field">
        <label for="${id}">${escapeHtml(item.key)}</label>
        <select id="${id}" class="select" data-setting-key="${escapeHtml(item.key)}">
          ${(item.choices || [])
            .map(
              (c) => `<option value="${escapeHtml(c)}" ${String(item.value) === c ? "selected" : ""}>${escapeHtml(c)}</option>`
            )
            .join("")}
        </select>
        <div class="card-subtitle">${escapeHtml(item.help)}</div>
      </div>`;
  }
  return `
    <div class="field">
      <label for="${id}">${escapeHtml(item.key)}</label>
      <input
        id="${id}"
        class="input"
        data-setting-key="${escapeHtml(item.key)}"
        type="${item.kind === "int" || item.kind === "float" ? "number" : "text"}"
        step="${item.kind === "float" ? "0.1" : "1"}"
        value="${escapeHtml(item.value ?? "")}"
      />
      <div class="card-subtitle">${escapeHtml(item.help)}</div>
    </div>`;
}
