# Security Policy — Claudeit

Claudeit manages multi-account Claude Code workflows through a central cloud host. Protecting authentication material and isolating owner access is a primary design requirement.

## Security Architecture

1. **Central Host Credential Isolation**
   - Raw Claude OAuth access tokens, refresh tokens, API keys, and `.credentials.json` / `credentials/` files reside **only** on the central host's persistent storage (`/var/data` with `0700` directory permissions).
   - Credentials are **never** stored in Supabase tables, sent to browser clients, saved in `localStorage`, or written to application logs.

2. **Authentication, Sessions, and CSRF**
   - Production deployments (`APP_ENV=production`) require **Supabase Auth** and explicitly reject `ALLOW_LOCAL_DEV_AUTH=true`.
   - Backend sessions use signed `HttpOnly`, `Secure`, `SameSite` cookies paired with double-submit CSRF verification (`X-CSRF-Token`) on mutating requests.
   - Strict CORS allowlists (`ALLOWED_ORIGINS`) and sliding-window rate limiting (`RATE_LIMIT_RPM`) protect all management routes.

3. **Device & Session Revocation**
   - Every browser or mobile login registers a device session in `SessionRegistry` (`/var/data/cloud_state/sessions.json`) and Supabase `devices`.
   - Revoking a device via `DELETE /api/v1/devices/{device_id}` immediately invalidates its API and WebSocket access.

4. **Database Row Level Security (RLS)**
   - All Supabase tables in `supabase/migrations/0001_claudeit_schema.sql` enforce `auth.uid() = user_id` (or `auth.uid() = id` on `profiles`) so users can only read and modify their own metadata.
   - `SUPABASE_SERVICE_ROLE_KEY` is used strictly on the backend and must never be configured in frontend (`web/`) environment variables.

5. **Log Redaction**
   - `cloud_backend/app/security/redaction.py` redacts Bearer tokens, `sk-ant-*` keys, JWTs, and password/secret JSON fields from logs.

## Reporting a Vulnerability

If you discover a security vulnerability in Claudeit:

- **Do not** open a public GitHub issue with exploit details, tokens, or credential contents.
- Report privately to the repository owner via GitHub Security Advisories (**Security → Advisories → Report a vulnerability**).
- Include:
  - Steps to reproduce the issue.
  - Affected component (`cloud_backend`, `web`, `supabase`, or `src/claude_swap`).
  - Environment details (host platform, browser, deployment target).
- **Never** include real OAuth tokens, API keys, `.credentials.json` files, or `SUPABASE_SERVICE_ROLE_KEY` values in a report.

## Out of Scope

- Access by a user or process running with the same OS privileges as the central host owner on `/var/data`.
- Misconfigured deployments where `APP_ENV` is left as `development` or `ALLOW_LOCAL_DEV_AUTH=true` in a public environment.
