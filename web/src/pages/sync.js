import { escapeHtml } from "../components/ui.js";
import { formatRelativeTime } from "../lib/device.js";

export function renderSyncPage(container, state, actions) {
  const sync = state.sync || state.dashboard?.sync || {};
  const history = sync.history || [];

  container.innerHTML = `
    <div class="grid-3">
      <div class="card">
        <div class="card-subtitle">Cloud Connection</div>
        <div class="metric-value">${state.connections?.sync_connected ? "Connected" : "Local Host"}</div>
        <div class="card-subtitle">${escapeHtml(state.connections?.sync_error || "Supabase metadata sync")}</div>
      </div>
      <div class="card">
        <div class="card-subtitle">Current Sync Version</div>
        <div class="metric-value">v${escapeHtml(sync.version ?? 1)}</div>
        <div class="card-subtitle">Pending changes: ${escapeHtml(sync.pending_changes ?? 0)}</div>
      </div>
      <div class="card">
        <div class="card-subtitle">Last Successful Sync</div>
        <div class="metric-value" style="font-size:16px; margin-top:8px;">${escapeHtml(formatRelativeTime(sync.last_sync_at))}</div>
        <div class="card-subtitle">${sync.last_error ? escapeHtml(sync.last_error) : "No sync errors"}</div>
      </div>
    </div>

    ${
      state.syncConflict
        ? `<div class="banner warn">
            <div>
              <strong>Sync conflict detected</strong>
              <div class="card-subtitle">Expected v${escapeHtml(state.syncConflict.expected_version)}, server is at v${escapeHtml(state.syncConflict.current_version)}.</div>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-sm" data-resolve="prefer_cloud">Use Cloud</button>
              <button class="btn btn-primary btn-sm" data-resolve="prefer_host">Use Central Host</button>
            </div>
          </div>`
        : ""
    }

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Synchronization Controls</h2>
          <div class="card-subtitle">Syncs preferences, aliases, and safe metadata. Credentials never leave the central host.</div>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-sm" data-pull>Pull from Cloud</button>
          <button class="btn btn-primary btn-sm" data-push>Push Local State</button>
        </div>
      </div>

      <h3 class="card-title" style="margin:14px 0 10px;">Synchronization History</h3>
      ${
        history.length === 0
          ? `<div class="empty-state">No synchronization runs recorded yet.</div>`
          : `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Operation</th>
                    <th>Version</th>
                    <th>Status</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  ${history
                    .map(
                      (h) => `
                    <tr>
                      <td>${escapeHtml(formatRelativeTime(h.timestamp))}</td>
                      <td style="text-transform:uppercase; font-size:12px;">${escapeHtml(h.operation)}</td>
                      <td>v${escapeHtml(h.version)}</td>
                      <td><span class="badge ${h.status === "ok" ? "ok" : "err"}">${escapeHtml(h.status)}</span></td>
                      <td>${escapeHtml(h.detail)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  container.querySelector("[data-pull]")?.addEventListener("click", () => actions.syncPull());
  container.querySelector("[data-push]")?.addEventListener("click", () => actions.syncPush());
  container.querySelectorAll("[data-resolve]").forEach((btn) => {
    btn.addEventListener("click", () => actions.resolveSync(btn.getAttribute("data-resolve")));
  });
}
