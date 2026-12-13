import { escapeHtml } from "../components/ui.js";
import { formatRelativeTime } from "../lib/device.js";

export function renderActivityPage(container, state, actions) {
  const items = state.activity?.items || state.dashboard?.recent_activity || [];
  const filter = state.activityCategory || "";

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Activity Timeline</h2>
          <div class="card-subtitle">Chronological structured events from the central host</div>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <select id="activity-filter" class="select" style="width:auto;">
            <option value="" ${filter === "" ? "selected" : ""}>All categories</option>
            ${["engine", "accounts", "autoswitch", "sync", "devices", "auth", "settings"]
              .map(
                (c) => `<option value="${c}" ${filter === c ? "selected" : ""}>${c}</option>`
              )
              .join("")}
          </select>
          <button class="btn btn-sm" data-refresh-activity>Refresh</button>
        </div>
      </div>

      ${
        items.length === 0
          ? `<div class="empty-state">No events matching this filter.</div>`
          : `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Category</th>
                    <th>Action</th>
                    <th>Severity</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  ${items
                    .map(
                      (ev) => `
                    <tr>
                      <td style="white-space:nowrap;">${escapeHtml(formatRelativeTime(ev.timestamp))}</td>
                      <td><span class="badge">${escapeHtml(ev.category)}</span></td>
                      <td>${escapeHtml(ev.action)}</td>
                      <td><span class="badge ${ev.severity === "error" ? "err" : ev.severity === "warning" ? "warn" : ""}">${escapeHtml(ev.severity)}</span></td>
                      <td>${escapeHtml(ev.message)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  container.querySelector("#activity-filter")?.addEventListener("change", (e) => {
    actions.loadActivity(e.target.value);
  });
  container.querySelector("[data-refresh-activity]")?.addEventListener("click", () => {
    actions.loadActivity(state.activityCategory || "");
  });
}
