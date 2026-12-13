import { confirmDialog, escapeHtml, renderUsageBars } from "../components/ui.js";

export function renderAccountsPage(container, state, actions) {
  const accounts = state.dashboard?.snapshot?.accounts || [];

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Managed Accounts (${accounts.length})</h2>
          <div class="card-subtitle">Credentials stay strictly on the central host. Only safe metadata & usage are shown.</div>
        </div>
        <button class="btn btn-sm" data-refresh-usage>Refresh usage</button>
      </div>

      ${
        accounts.length === 0
          ? `<div class="empty-state">No accounts configured on the central host yet. Run <code>cswap add</code> or <code>cswap login</code> on the host.</div>`
          : `<div class="grid-2">
              ${accounts
                .map(
                  (acc) => `
                <div class="card" style="background:var(--bg-elevated);">
                  <div class="card-header" style="margin-bottom:8px;">
                    <div>
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span style="font-weight:600;">#${escapeHtml(acc.number)} ${escapeHtml(acc.display_name)}</span>
                        ${acc.is_active ? `<span class="badge ok">Active</span>` : ""}
                        ${acc.disabled ? `<span class="badge warn">Disabled</span>` : ""}
                      </div>
                      <div class="card-subtitle" style="margin-top:2px;">
                        ${escapeHtml(acc.email)} · ${escapeHtml(acc.display_tag)} · ${escapeHtml(acc.kind)}
                      </div>
                    </div>
                  </div>

                  ${renderUsageBars(acc)}

                  <div class="card-subtitle" style="margin-top:12px;">
                    Threshold: ${acc.policy?.threshold != null ? `${acc.policy.threshold}%` : "Global"} · Priority: ${acc.policy?.priority ?? 0}
                  </div>

                  <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:14px;">
                    <button class="btn btn-primary btn-sm" data-switch="${escapeHtml(acc.number)}" ${acc.is_active || !acc.switchable ? "disabled" : ""}>
                      ${acc.is_active ? "Current" : "Switch to"}
                    </button>
                    <button class="btn btn-sm" data-toggle-disable="${escapeHtml(acc.number)}" data-disabled="${acc.disabled}">
                      ${acc.disabled ? "Enable" : "Disable"}
                    </button>
                    <button class="btn btn-sm" data-edit-policy="${escapeHtml(acc.number)}">
                      Policy
                    </button>
                  </div>
                </div>`
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  container.querySelector("[data-refresh-usage]")?.addEventListener("click", () => actions.refreshUsage());

  container.querySelectorAll("[data-switch]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-switch");
      const ok = await confirmDialog({
        title: `Switch active account to #${id}?`,
        message: "This updates the live Claude Code login on the central host.",
        confirmLabel: "Switch account",
      });
      if (ok) await actions.switchAccount(id);
    });
  });

  container.querySelectorAll("[data-toggle-disable]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-toggle-disable");
      const currentlyDisabled = btn.getAttribute("data-disabled") === "true";
      await actions.toggleAccountDisabled(id, !currentlyDisabled);
    });
  });

  container.querySelectorAll("[data-edit-policy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-edit-policy");
      const acc = accounts.find((a) => a.number === id);
      if (!acc) return;
      openPolicyModal(acc, actions.updateAccountPolicy);
    });
  });
}

function openPolicyModal(acc, onSave) {
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <h3 class="card-title" style="font-size:16px; margin-bottom:12px;">Account #${escapeHtml(acc.number)} Policy</h3>
      <form id="policy-form">
        <div class="field">
          <label for="pol-alias">Alias</label>
          <input id="pol-alias" class="input" type="text" value="${escapeHtml(acc.alias || "")}" placeholder="e.g. work" />
        </div>
        <div class="field">
          <label for="pol-threshold">Switch-away threshold % (40 - 99.9, blank = global)</label>
          <input id="pol-threshold" class="input" type="number" step="0.1" min="40" max="99.9" value="${acc.policy?.threshold ?? ""}" />
        </div>
        <div class="field">
          <label for="pol-priority">Priority (0 - 1000)</label>
          <input id="pol-priority" class="input" type="number" min="0" max="1000" value="${acc.policy?.priority ?? 0}" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn" data-cancel>Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>`;
  backdrop.querySelector("[data-cancel]").addEventListener("click", () => backdrop.remove());
  backdrop.querySelector("#policy-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const alias = backdrop.querySelector("#pol-alias").value.trim();
    const thRaw = backdrop.querySelector("#pol-threshold").value.trim();
    const prioRaw = backdrop.querySelector("#pol-priority").value.trim();
    const payload = {
      alias: alias || null,
      clear_alias: alias === "" && Boolean(acc.alias),
      threshold: thRaw ? Number(thRaw) : null,
      clear_threshold: thRaw === "" && acc.policy?.threshold != null,
      priority: prioRaw ? Number(prioRaw) : 0,
    };
    backdrop.remove();
    await onSave(acc.number, payload);
  });
  document.body.appendChild(backdrop);
}
