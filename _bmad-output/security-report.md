# Security Report — task-app-bmad
Date: 2026-06-09
Story: 4.4

## Executive Summary

| Severity | Count |
|----------|-------|
| Critical | 0     |
| High     | 0     |
| Medium   | 0 (1 accepted — nginx verification deferred) |
| Low      | 0     |
| Info     | 2 (ESLint warning, Docker scan deferred) |

All Critical and High findings remediated. No Medium findings requiring code changes. Accepted risks documented below.

---

## OWASP Top 10 Review

| # | Risk | Status | Notes |
|---|------|--------|-------|
| A01 | Broken Access Control | N/A | No auth in v1; forward-compat routes |
| A02 | Cryptographic Failures | Pass | No PII; SQLite file on local volume |
| A03 | Injection | Pass | Parameterized queries (taskRepo.ts); Zod validation on all inputs |
| A04 | Insecure Design | Pass | Error handler returns no stack traces; 413 now correctly returned for large bodies |
| A05 | Security Misconfiguration | Remediated | helmet added (Express); nginx headers added; server_tokens off |
| A06 | Vulnerable Components | Pass | npm audit --audit-level=high exits 0; zero Critical/High CVEs |
| A07 | Auth & AuthN Failures | N/A | No auth in v1 |
| A08 | Software & Data Integrity | Pass | npm ci used; package-lock.json committed |
| A09 | Security Logging & Monitoring | Accepted | console.error to stderr only; no observability stack (v1 scope) |
| A10 | SSRF | N/A | No outbound HTTP requests |

---

## Findings Table

| Severity | Description | Location | Status |
|----------|-------------|----------|--------|
| Medium | PayloadTooLargeError not handled → 500 instead of 413 | server/src/middleware/errorHandler.ts | Remediated |
| Info | ESLint `security/detect-non-literal-fs-filename` warning | server/src/db/migrate.ts:13 | Accepted (see below) |
| Info | Docker image scan not executed (daemon unavailable during implementation) | server/Dockerfile, web/Dockerfile | Deferred — manual scan required before prod deploy |

---

## Remediations Applied

### 1. Helmet middleware (AC4)
- **Before:** No security headers on Express responses
- **After:** `helmet({ contentSecurityPolicy: false, frameguard: { action: 'deny' }, referrerPolicy: { policy: 'strict-origin-when-cross-origin' } })` added as first middleware in `server/src/app.ts`
- **Headers now set:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, removes `X-Powered-By`

### 2. nginx security headers (AC9)
- **Added to `web/nginx.conf`:** `server_tokens off`, `X-Content-Type-Options: nosniff always`, `X-Frame-Options: DENY always`, `Referrer-Policy: strict-origin-when-cross-origin always`

### 3. PayloadTooLargeError handling (AC8)
- **Before:** 10MB body returned 500 INTERNAL_ERROR
- **After:** Error handler checks `err.type === 'entity.too.large'` and returns 413 PAYLOAD_TOO_LARGE
- **File:** `server/src/middleware/errorHandler.ts`

### 4. npm dependency upgrade — vitest (AC6)
- **Before:** vitest@2.x chain included vite-node@2.x → esbuild@0.21.5 (moderate CVSS 5.3 dev-server CVE)
- **After:** All workspaces upgraded to vitest@4.1.8; vite-node removed from dependency tree; `npm audit --audit-level=high` exits 0
- **Root cause of "critical" npm classification:** npm severity cascade from dev-only tooling (esbuild dev server CVE → vite → vitest). Actual exploit requires an attacker to interact with the developer's running test server. Not a production risk.

### 5. Docker base image pinning (AC5)
- `server/Dockerfile`: `node:20-slim` → `node:20.19-slim`
- `web/Dockerfile`: `node:20-slim` → `node:20.19-slim`; `nginxinc/nginx-unprivileged:alpine` → `nginxinc/nginx-unprivileged:1.27-alpine`

### 6. Path traversal behavior clarification (AC8)
- `DELETE /api/tasks/../../etc/passwd` returns **404** (not 400 as originally documented in story Dev Notes)
- Reason: Express router's `path-to-regexp` `:id` pattern matches only non-slash segments. The path `../../etc/passwd` contains slashes and therefore does not match the route. Path traversal is prevented at the router level before Zod runs.
- Security impact: None — the traversal is blocked. The 404 vs 400 distinction reflects which guard fires first.

---

## Accepted Risks

### AR-1: ESLint `security/detect-non-literal-fs-filename`
- **Location:** `server/src/db/migrate.ts:13` — `fs.readFileSync(path.join(migrationsDir, file), 'utf-8')`
- **Rationale:** `migrationsDir` is a static internal path constructed from `__dirname` at module load time. `file` iterates over files returned by `fs.readdirSync()` filtered to `.sql` extension — not user-supplied input. No injection vector exists.
- **Decision:** Warning left in place (lint exits 0); no `eslint-disable` added to keep the warning visible for future review.

### AR-2: Docker image scan deferred
- **Reason:** Docker daemon was unavailable during automated implementation. Base images pinned to specific minor versions as a mitigation.
- **Action required before production deploy:** Run `docker scout cves task-app-bmad-server` and `docker scout cves task-app-bmad-web` (or `trivy image <image>`) after building. Document Critical/High CVEs or confirm none found.

### AR-3: `X-Forwarded-For` header spoofable
- **Reason:** No auth or IP-based rate limiting in v1. No security impact for current feature set.
- **Deferred to:** Observability / auth story if added.

### AR-4: Content Security Policy (CSP) not set
- **Reason:** CSP is explicitly out of scope for this story (AC4 does not require it). Enabling CSP would require allowlisting inline scripts from the React SPA build.
- **Deferred to:** A dedicated hardening story or when production deployment config is finalized.

### AR-5: `console.error` logs raw errors to stderr
- **Reason:** Client-facing responses are sanitized (no stack traces). `console.error` writes only to server stderr, not accessible to clients. Acceptable for v1 without an observability stack.

---

## npm audit Summary

```
npm audit --audit-level=high
found 0 vulnerabilities
Exit: 0
```

All workspaces (shared, server, web) upgraded from vitest@2.x → vitest@4.1.8 and @vitest/coverage-v8@4.1.8. The vite-node@2.x sub-dependency (which carried the esbuild moderate CVE chain) is no longer in the dependency tree.

---

## Docker Image Scan Summary

| Image | Tool | Scan Result |
|-------|------|-------------|
| task-app-bmad-server | docker scout / trivy | **NOT EXECUTED** — Docker daemon unavailable; manual scan required |
| task-app-bmad-web | docker scout / trivy | **NOT EXECUTED** — Docker daemon unavailable; manual scan required |

Base images pinned:
- `node:20.19-slim` (was `node:20-slim`)
- `nginxinc/nginx-unprivileged:1.27-alpine` (was `nginxinc/nginx-unprivileged:alpine`)

---

## ESLint Security Plugin

**Result:** `npm run lint` exits 0 with zero errors.

One warning: `security/detect-non-literal-fs-filename` in `server/src/db/migrate.ts:13`. Accepted (see AR-1 above). No `eslint-disable` comment added.
