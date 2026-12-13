# Contributing to Claudeit

Contributions—bug fixes, tests, security improvements, UI refinements, and documentation updates—are welcome.

## Repository Layout

- `src/claude_swap/` — Preserved `claude-swap` Python engine, CLI, and TUI.
- `cloud_backend/` — FastAPI central host backend, adapters, security, sync, and WebSocket server.
- `web/` — Vite + Vanilla JS black-first web dashboard and PWA assets.
- `supabase/migrations/` — PostgreSQL schema and Row Level Security migrations.
- `docs/` — Architecture, security, and deployment guides.
- `tests/` — Unit and integration tests (`test_cloud_backend.py` + original `claude-swap` suite).

## Core Engineering Rules

1. **Preserve `src/claude_swap/`:** Do not rewrite `switcher.py`, `autoswitch.py`, `credentials.py`, or CLI/TUI interfaces for web convenience. Integrate through adapters in `cloud_backend/app/adapters/`.
2. **Never Leak Credentials:** Never log, return in API responses, or sync to Supabase/frontend `localStorage` any raw Claude OAuth access tokens, refresh tokens, API keys, or `.credentials.json` contents.
3. **Respect Lock Ordering & Event Loop:** Run blocking `claude_swap` engine calls in worker threads (`asyncio.to_thread`), never on the FastAPI event loop, and never hold filesystem locks across network requests.
4. **UI Design System:** Keep the neutral black/charcoal/grey/white palette defined in `web/src/styles/tokens.css`. Do not introduce blue, cyan, or neon accents, and reserve green/yellow/red strictly for meaningful status indicators.
5. **No Secrets in Git:** Never commit `.env` files, Supabase service-role keys, or `.cswap` exports.

## Development & Testing

```bash
# Backend integration tests
pytest tests/test_cloud_backend.py -n 0 -v

# Engine test suite (runs against isolated temp home)
pytest

# Frontend production build check
cd web && npm install && npm run build
```

## Pull Request Checklist

- Keep each pull request focused on a single problem or feature.
- Add or update tests covering your change (backend tests in `tests/test_cloud_backend.py` or `tests/test_<module>.py`).
- Update relevant documentation in `docs/` when behavior, endpoints, or deployment configuration changes.
- Report honestly which checks ran and what platforms/environments were not tested.
