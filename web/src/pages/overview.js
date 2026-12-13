import { escapeHtml, renderUsageBars } from "../components/ui.js";
import { formatRelativeTime } from "../lib/device.js";

export function renderOverviewPage(container, state, actions) {
  const snap = state.dashboard?.snapshot || { accounts: [], count: 0 };
  const active = snap.active_account;
  const auto = state.dashboard?.autoswitch || { state: "unavailable" };
  const sync = state.dashboard?.sync || {};
  const devices = state.dashboard?.devices || [];
  const activity = state.dashboard?.recent_activity || [];
  const warnings = state.dashboard?.warnings || [];

  container.innerHTML = `
    ${warnings
      .map(
        (w) => `<div class="banner warn"><span style="font-size:13px; color:var(--status-warning);">${escapeHtml(w)}</span></div>`
      )
      .join("")}

    <div class="grid-3">
      <div class="card">
        <div class="card-subtitle">Active Account</div>
        <div class="metric-value">${active ? escapeHtml(active.display_name) : "None"}</div>
        <div class="card-subtitle">
          ${active ? `Slot ${escapeHtml(active.number)} · ${escapeHtml(active.display_tag)}` : "No active login detected"}
        </div>
      </div>

      <div class="card">
        <div class="card-subtitle">Auto-Switch Engine</div>
        <div class="metric-value" style="text-transform:capitalize;">${escapeHtml(auto.state || "stopped")}</div>
        <div class="card-subtitle">
          Strategy: ${escapeHtml(auto.config?.strategy || "best")} · Threshold: ${auto.config?.threshold ?? "—"}%
        </div>
      </div>

      <div class="card">
        <div class="card-subtitle">Cloud Synchronization</div>
        <div class="metric-value">v${escapeHtml(sync.version ?? 1)}</div>
        <div class="card-subtitle">
          Last sync: ${escapeHtml(formatRelativeTime(sync.last_sync_at))} · ${devices.filter((d) => d.session_status === "active").length} active devices
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Active Account Usage</h2>
            <div class="card-subtitle">Live snapshot from central host</div>
          </div>
          <button class="btn btn-sm" data-refresh-usage>Refresh usage</button>
        </div>
        ${active ? renderUsageBars(active) : `<div class="empty-state">No active account selected on central host.</div>`}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Recent Activity</h2>
            <div class="card-subtitle">Latest central engine & cloud events</div>
          </div>
          <button class="btn btn-sm" data-nav="activity">View all</button>
        </div>
        ${
          activity.length === 0
            ? `<div class="empty-state">No recorded events yet.</div>`
            : `<div style="display:flex; flex-direction:column; gap:10px;">
                ${activity
                  .slice(0, 6)
                  .map(
                    (ev) => `
                  <div style="display:flex; justify-content:space-between; gap:10px; border-bottom:1px solid var(--border-subtle); padding-bottom:8px;">
                    <div>
                      <div style="font-size:13px;">${escapeHtml(ev.message)}</div>
                      <div class="card-subtitle">${escapeHtml(ev.category)} · ${escapeHtml(ev.action)}</div>
                    </div>
                    <div class="card-subtitle" style="white-space:nowrap;">${escapeHtml(formatRelativeTime(ev.timestamp))}</div>
                  </div>`
                  )
                  .join("")}
              </div>`
        }
      </div>
    </div>
  `;

  container.querySelector("[data-refresh-usage]")?.addEventListener("click", () => actions.refreshUsage());
  container.querySelector("[data-nav='activity']")?.addEventListener("click", () => actions.navigate("activity"));
}
