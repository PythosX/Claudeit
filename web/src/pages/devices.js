import { confirmDialog, escapeHtml } from "../components/ui.js";
import { formatRelativeTime } from "../lib/device.js";

export function renderDevicesPage(container, state, actions) {
  const devices = state.devices || state.dashboard?.devices || [];

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Registered Devices (${devices.length})</h2>
          <div class="card-subtitle">Revoking a device immediately invalidates its session on the central host.</div>
        </div>
        <button class="btn btn-sm" data-refresh-devices>Refresh</button>
      </div>

      ${
        devices.length === 0
          ? `<div class="empty-state">No registered devices found.</div>`
          : `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Platform</th>
                    <th>Last Active</th>
                    <th>Last Sync</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  ${devices
                    .map(
                      (d) => `
                    <tr>
                      <td>
                        <div style="font-weight:500;">
                          ${escapeHtml(d.device_name)}
                          ${d.is_current ? `<span class="badge ok" style="margin-left:6px;">Current</span>` : ""}
                        </div>
                        <div class="card-subtitle" style="text-transform:capitalize;">${escapeHtml(d.device_type)}</div>
                      </td>
                      <td>${escapeHtml(d.browser)} · ${escapeHtml(d.os)}</td>
                      <td>${escapeHtml(formatRelativeTime(d.last_active_at))}</td>
                      <td>${escapeHtml(formatRelativeTime(d.last_sync_at))}</td>
                      <td>
                        <span class="badge ${d.session_status === "active" ? "ok" : "err"}">${escapeHtml(d.session_status)}</span>
                      </td>
                      <td style="text-align:right;">
                        ${
                          d.session_status === "active"
                            ? `<button class="btn btn-danger btn-sm" data-revoke="${escapeHtml(d.id)}" data-name="${escapeHtml(d.device_name)}">Revoke</button>`
                            : ""
                        }
                      </td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  container.querySelector("[data-refresh-devices]")?.addEventListener("click", () => actions.loadDevices());
  container.querySelectorAll("[data-revoke]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-revoke");
      const name = btn.getAttribute("data-name");
      const ok = await confirmDialog({
        title: `Revoke access for ${name}?`,
        message: "This device will be signed out immediately and must re-authenticate to access Claudeit.",
        confirmLabel: "Revoke access",
        danger: true,
      });
      if (ok) await actions.revokeDevice(id);
    });
  });
}
