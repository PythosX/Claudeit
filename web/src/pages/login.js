import { brandMarkSvg, escapeHtml } from "../components/ui.js";
import { detectDeviceMetadata } from "../lib/device.js";

export function renderLoginPage(container, { health, onLogin, error }) {
  const detected = detectDeviceMetadata();
  const hostOk = health?.connections?.host_connected;
  const authMode = health?.auth_mode || "supabase";

  container.innerHTML = `
    <div class="auth-shell">
      <div class="auth-card">
        <div class="brand-lockup">
          ${brandMarkSvg(28)}
          <div>
            <div class="brand-title">Claudeit</div>
          </div>
        </div>
        <div class="brand-tagline">One system. Every device. Always connected.</div>

        <div style="margin: 18px 0 20px;">
          <span class="status-pill">
            <span class="dot ${hostOk ? "ok" : "err"}"></span>
            <span>Central host: <strong>${hostOk ? "Online" : "Offline / Unreachable"}</strong></span>
          </span>
        </div>

        ${error ? `<div class="banner err" style="margin-bottom:16px;"><span style="font-size:13px; color:var(--status-error);">${escapeHtml(error)}</span></div>` : ""}

        <form id="login-form">
          <div class="field">
            <label for="login-email">Owner email</label>
            <input id="login-email" class="input" type="email" autocomplete="email" required placeholder="you@example.com" />
          </div>
          <div class="field">
            <label for="login-password">Password</label>
            <input id="login-password" class="input" type="password" autocomplete="current-password" required placeholder="••••••••" />
          </div>
          <div class="field">
            <label for="login-device">Device label</label>
            <input id="login-device" class="input" type="text" maxlength="80" value="${escapeHtml(detected.device_name)}" required />
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%; margin-top:6px;">
            Sign in to Claudeit
          </button>
        </form>

        <div class="card-subtitle" style="margin-top:16px; font-size:12px;">
          Auth mode: ${escapeHtml(authMode === "supabase" ? "Supabase Auth" : "Local Development Auth")} · Credentials stay on the central host.
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector("#login-form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = container.querySelector("#login-email").value.trim();
    const password = container.querySelector("#login-password").value;
    const deviceName = container.querySelector("#login-device").value.trim() || detected.device_name;
    await onLogin({
      email,
      password,
      ...detected,
      device_name: deviceName,
    });
  });
}
