import { getApiBase, getWsToken } from "./api.js";

export class RealtimeClient {
  constructor({ onEvent, onStateChange }) {
    this.onEvent = onEvent;
    this.onStateChange = onStateChange;
    this.ws = null;
    this.stopped = false;
    this.attempt = 0;
    this.pingTimer = null;
    this.reconnectTimer = null;
  }

  connect() {
    this.stopped = false;
    this._open();
  }

  disconnect() {
    this.stopped = true;
    clearInterval(this.pingTimer);
    clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.onStateChange?.("disconnected");
  }

  _buildUrl() {
    const base = getApiBase();
    const token = getWsToken();
    let wsBase;
    if (base) {
      wsBase = base.replace(/^http/i, "ws");
    } else {
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      wsBase = `${proto}//${window.location.host}`;
    }
    const qs = token ? `?token=${encodeURIComponent(token)}` : "";
    return `${wsBase}/ws${qs}`;
  }

  _open() {
    if (this.stopped) return;
    this.onStateChange?.("connecting");
    const ws = new WebSocket(this._buildUrl());
    this.ws = ws;

    ws.onopen = () => {
      this.attempt = 0;
      this.onStateChange?.("connected");
      clearInterval(this.pingTimer);
      this.pingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send("ping");
        }
      }, 25000);
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg?.type === "pong") return;
        this.onEvent?.(msg);
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onclose = () => {
      clearInterval(this.pingTimer);
      this.onStateChange?.("disconnected");
      if (!this.stopped) {
        const delay = Math.min(30000, 1000 * Math.pow(2, this.attempt));
        this.attempt += 1;
        this.reconnectTimer = setTimeout(() => this._open(), delay);
      }
    };

    ws.onerror = () => {
      ws.close();
    };
  }
}
