# Claudeit

**One system. Every device. Always connected.**

Claudeit is a centralized, cloud-hosted management dashboard for **Claude Swap**. It runs the preserved `claude-swap` Python engine on one central cloud host and gives the authorized owner secure, real-time access from any desktop, tablet, or mobile browser—without installing Python, Docker, or Claude Swap on client devices.

---

## Architecture (Option A — One Central Cloud Computer)

```text
Mobile / Laptop / Tablet Browser (Vite PWA)
                 │  HTTPS + WebSockets (/ws)
                 ▼
       FastAPI Central Backend (Render)
                 │  Thread-safe Adapters
                 ▼
  Preserved Claude Swap Python Engine (src/claude_swap/)
                 │  Local Locks + Persistent Disk (/var/data)
                 ▼
     Supabase (Auth, Devices, Preferences, Sync Versions)
```

- **Central Host (`cloud_backend/`):** FastAPI + Uvicorn managing a single `EngineManager` lifecycle, WebSocket event broadcasting, rate limiting, CSRF protection, and device session revocation.
- **Preserved Engine (`src/claude_swap/`):** Original `ClaudeAccountSwitcher`, `AutoSwitchEngine`, `SnapshotSource`, `settings`, and `cswap` CLI/TUI remain intact and usable independently.
- **Web Dashboard (`web/`):** Minimalist, black-first Vite + Vanilla JS application with responsive mobile drawer, optional PWA installation, offline fallback, and six independent connection-state indicators.
- **Database & Auth (`supabase/`):** PostgreSQL schema with Row Level Security (RLS) for user profiles, registered devices, preferences, non-secret account metadata, sync versions, and activity events. Raw OAuth tokens and credentials **never** leave the central host.

---

## Key Features

- **Universal Browser Access:** Manage accounts, usage snapshots, and automatic switching from Android, iOS, Windows, macOS, or Linux browsers.
- **Real-Time Monitoring:** WebSocket updates with exponential backoff and ping/pong heartbeat, distinguishing Browser, API, Central Host, Engine Init, Engine Operational, and Cloud Sync states.
- **Device & Session Management:** Track active browser/mobile sessions and revoke any device immediately.
- **Versioned Cloud Sync:** Push/pull preferences and safe account metadata with version checking, `409 Conflict` detection, conflict resolution, and idempotency keys.
- **Portable Deployment:** Ready for Render (backend + `/var/data` disk) paired with Vercel, Netlify, or Cloudflare Pages (frontend).

---

## Documentation

- [Cloud Architecture](docs/cloud-architecture.md) — Central host design, adapters, and connection states
- [Cloud Security](docs/cloud-security.md) — Credential isolation, RLS, CSRF, and session revocation
- [Browser-Only Deployment Guide](docs/deployment.md) — Step-by-step GitHub, Supabase, Render, Vercel, Netlify, and Cloudflare Pages setup
- [Engine Architecture](docs/architecture.md) — Original `claude-swap` module map and locking rules
- [Auto-Switch](docs/auto-switch.md) · [Session Mode](docs/session-mode.md) · [JSON Output](docs/json-output.md)

---

## Local Development

### 1. Backend (FastAPI + Claude Swap)

```bash
python -m venv .venv
# Activate .venv, then:
pip install -e .
pip install -r cloud_backend/requirements.txt
uvicorn cloud_backend.app.main:app --reload --port 8000
```

In non-production (`APP_ENV=development`), local dev auth can be enabled via `.env` (`ALLOW_LOCAL_DEV_AUTH=true`). See [.env.example](.env.example).

### 2. Frontend (Vite)

```bash
cd web
npm install
npm run dev
```

Vite serves the dashboard at `http://localhost:5173` and proxies `/api`, `/ws`, and `/healthz` to `http://localhost:8000`.

### 3. Original CLI

The original `claude-swap` CLI and TUI remain completely intact:

```bash
cswap help
cswap list
cswap status
cswap watch
```

---

## Testing

```bash
# Cloud backend integration tests
pytest tests/test_cloud_backend.py -n 0 -v

# Full claude-swap test suite
pytest

# Frontend production build
cd web && npm run build
```

---

## License & Attribution

Released under the [MIT License](LICENSE). Built on top of **claude-swap** by Onur Cetinkol, preserving its core engine, locking protocol, and CLI/TUI interfaces.
