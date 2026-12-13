import { confirmDialog, escapeHtml } from "../components/ui.js";
import { formatRelativeTime } from "../lib/device.js";

export function renderAutoswitchPage(container, state, actions) {
  const auto = state.dashboard?.autoswitch || { state: "unavailable", running: false, config: {} };
  const cfg = auto.config || {};
  const statusTone =
    auto.state === "running"
      ? "ok"
      : auto.state === "stopped"
      ? "warn"
      : "err";

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Automatic Management</h2>
          <div class="card-subtitle">Controlled AutoSwitchEngine running on the central host</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="badge ${statusTone}" style="text-transform:capitalize;">${escapeHtml(auto.state || "unavailable")}</span>
          ${
            auto.running
              ? `<button class="btn btn-danger btn-sm" data-stop>Stop engine</button>`
              : `<button class="btn btn-primary btn-sm" data-start ${auto.state === "unavailable" ? "disabled" : ""}>Start engine</button>`
          }
        </div>
      </div>

      ${auto.last_error ? `<div class="banner err" style="margin-bottom:14px;"><span>${escapeHtml(auto.last_error)}</span></div>` : ""}
      ${
        auto.last_event
          ? `<div class="card" style="background:var(--bg-elevated); margin-bottom:16px;">
              <div class="card-subtitle">Last Engine Event · ${escapeHtml(formatRelativeTime(auto.last_event.timestamp))}</div>
              <div style="margin-top:4px;">${escapeHtml(auto.last_event.message || auto.last_event.type)}</div>
            </div>`
          : ""
      }

      <form id="autoswitch-form">
        <div class="grid-2">
          <div class="field">
            <label for="as-threshold">5-hour threshold (%)</label>
            <input id="as-threshold" class="input" type="number" step="0.1" min="40" max="99.9" value="${cfg.threshold ?? 90}" />
          </div>
          <div class="field">
            <label for="as-weekly">Weekly threshold (% optional)</label>
            <input id="as-weekly" class="input" type="number" step="0.1" min="50" max="99.9" value="${cfg.weekly_threshold ?? ""}" placeholder="Inherits 5h threshold" />
          </div>
          <div class="field">
            <label for="as-strategy">Selection strategy</label>
            <select id="as-strategy" class="select">
              ${["best", "weekly-first", "consume-first", "priority-consume-first"]
                .map(
                  (s) =>
                    `<option value="${s}" ${cfg.strategy === s ? "selected" : ""}>${s}</option>`
                )
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="as-interval">Poll interval (seconds)</label>
            <input id="as-interval" class="input" type="number" min="15" max="3600" value="${cfg.interval_seconds ?? 60}" />
          </div>
          <div class="field">
            <label for="as-cooldown">Cooldown (seconds)</label>
            <input id="as-cooldown" class="input" type="number" min="0" max="86400" value="${cfg.cooldown_seconds ?? 300}" />
          </div>
          <div class="field">
            <label for="as-hysteresis">Hysteresis (%)</label>
            <input id="as-hysteresis" class="input" type="number" step="0.5" min="0" max="50" value="${cfg.hysteresis_pct ?? 10}" />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Save policy</button>
      </form>
    </div>
  `;

  container.querySelector("[data-start]")?.addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: "Start automatic management?",
      message: "The central host will periodically poll usage and switch accounts according to your configured thresholds.",
      confirmLabel: "Start engine",
    });
    if (ok) await actions.startAutoswitch();
  });

  container.querySelector("[data-stop]")?.addEventListener("click", () => actions.stopAutoswitch());

  container.querySelector("#autoswitch-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const weeklyRaw = container.querySelector("#as-weekly").value.trim();
    const payload = {
      threshold: Number(container.querySelector("#as-threshold").value),
      weekly_threshold: weeklyRaw ? Number(weeklyRaw) : null,
      strategy: container.querySelector("#as-strategy").value,
      interval_seconds: Number(container.querySelector("#as-interval").value),
      cooldown_seconds: Number(container.querySelector("#as-cooldown").value),
      hysteresis_pct: Number(container.querySelector("#as-hysteresis").value),
    };
    await actions.saveAutoswitchSettings(payload);
  });
}
