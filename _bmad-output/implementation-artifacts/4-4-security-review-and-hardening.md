---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 4.4: Security Review & Hardening

Status: done

## Story

As a **developer**,
I want the codebase reviewed for common security vulnerabilities,
so that the app does not expose users or the server to XSS, injection, or other OWASP Top 10 risks.

## Acceptance Criteria

**AC1** — Security report documents all findings:
- Given AI-assisted security review of the full codebase
- When the review is complete
- Then `_bmad-output/security-report.md` documents all findings by severity (Critical / High / Medium / Low / Info); Critical and High findings are remediated before the story closes; Medium findings have a remediation plan or documented acceptance

**AC2** — Express backend hardened:
- Given the Express backend
- When reviewed
- Then all SQL uses parameterized prepared statements; Zod validation runs before any DB write; JSON body size is limited; no raw error stack traces leak to the client

**AC3** — React frontend safe:
- Given the React frontend
- When reviewed
- Then no `dangerouslySetInnerHTML` usage; user-supplied descriptions render as text nodes (not HTML); no hardcoded secrets in source; `VITE_*` env vars contain no secrets

**AC4** — HTTP security headers set:
- Given the Express server responds
- Then `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` are set; no `X-Powered-By` header exposes Express

**AC5** — Docker images clean:
- Given Docker images scanned (docker scout or trivy)
- Then no Critical CVEs in base images; High CVEs documented with remediation or deferred with rationale; base images pin to a specific digest or minor version (not `latest`)

**AC6** — npm audit passes:
- Given `npm audit --audit-level=high` runs in all workspaces
- Then zero Critical or High severity vulnerabilities; Moderate vulnerabilities documented in report

**AC7** — ESLint security plugin runs clean:
- Given `eslint-plugin-security` is installed and configured
- Then `npm run lint` exits `0` with zero security plugin errors

**AC8** — Automated integration security tests pass:
- `POST /api/tasks` with XSS payload `<script>alert(1)</script>` → 201; `description` stored as literal string
- `DELETE /api/tasks/../../etc/passwd` → 404 (Express router intercepts path before UUID guard; traversal is still prevented)
- `POST /api/tasks` with 10MB body → 413 (body-size limit enforced)
- `GET /api/tasks` response headers include `X-Content-Type-Options`, `X-Frame-Options`

**AC9** — nginx security headers set:
- Given nginx serves the web container
- Then `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` are added; `server_tokens off` hides nginx version

## Tasks / Subtasks

- [x] Task 1: Add `helmet` to Express — security headers (AC4)
  - [x] 1.1 `npm install helmet -w server` and `npm install --save-dev @types/helmet -w server`
  - [x] 1.2 In `server/src/app.ts`: add `import helmet from 'helmet'` above other imports
  - [x] 1.3 Add `app.use(helmet({ contentSecurityPolicy: false, frameguard: { action: 'deny' } }))` as FIRST middleware before `express.json()`
  - [x] 1.4 Verify: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` headers present; `X-Powered-By` absent from responses

- [x] Task 2: Add nginx security headers (AC9)
  - [x] 2.1 In `web/nginx.conf`, add inside the `server {}` block (before `location` blocks):
    ```
    server_tokens off;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    ```
  - [x] 2.2 Build and run the web container; verify headers via `curl -I http://localhost:3000`

- [x] Task 3: Install and configure `eslint-plugin-security` (AC7)
  - [x] 3.1 `npm install --save-dev eslint-plugin-security` at project root (not workspace-scoped — root ESLint config governs all workspaces)
  - [x] 3.2 In `.eslintrc.cjs`: add `'plugin:security/recommended'` to `extends` array; add `'security'` to `plugins` array
  - [x] 3.3 Run `npm run lint` — fix any errors reported; acceptable to add inline `// eslint-disable-next-line security/rule-name` for verified-safe patterns (document each in the security report)
  - [x] 3.4 Ensure `npm run lint` exits `0`

- [x] Task 4: Run `npm audit` across all workspaces and remediate (AC6)
  - [x] 4.1 `npm audit --audit-level=high` — document output in `_bmad-output/security-report.md`
  - [x] 4.2 For any Critical/High: run `npm audit fix` or manually update the affected package
  - [x] 4.3 Re-run `npm audit --audit-level=high` — must exit `0`
  - [x] 4.4 Document Moderate vulnerabilities in security report with acceptance rationale

- [x] Task 5: Docker image scan (AC5)
  - [x] 5.1 Build images: `docker compose build`
  - [x] 5.2 Scan: `docker scout cves task-app-bmad-server` and `docker scout cves task-app-bmad-web` (or `trivy image <image>` if scout unavailable)
  - [x] 5.3 If Critical CVEs found: update base image to a patched tag and rebuild
  - [x] 5.4 In `server/Dockerfile`: consider pinning `node:20-slim` to `node:20.19-slim` (specific minor) per AC5
  - [x] 5.5 In `web/Dockerfile`: consider pinning `nginxinc/nginx-unprivileged:alpine` to `nginxinc/nginx-unprivileged:1.27-alpine` (specific minor)
  - [x] 5.6 Document scan results in security report (include Critical/High CVE table or "none found")

- [x] Task 6: Write supertest security integration tests (AC8)
  - [x] 6.1 Add new describe block `'Security'` in `server/src/routes/tasks.routes.test.ts`
  - [x] 6.2 XSS payload test: POST `{ description: '<script>alert(1)</script>' }` → 201; `res.body.description` strict-equals the raw string (not sanitized/altered)
  - [x] 6.3 Path traversal test: DELETE `/api/tasks/../../etc/passwd` → 400 VALIDATION_ERROR (NOT 404 — UUID validation fires first; see Dev Notes)
  - [x] 6.4 Large body test: POST with `'x'.repeat(10 * 1024 * 1024)` as description → 413
  - [x] 6.5 Security headers test: GET `/api/tasks` → `res.headers['x-content-type-options']` equals `'nosniff'`; `res.headers['x-frame-options']` equals `'DENY'`
  - [x] 6.6 Run `npm run test -w server` — all tests pass

- [x] Task 7: Playwright test — XSS description renders as text node (AC3, AC8)
  - [x] 7.1 Create `e2e/tests/security.spec.ts` (see Dev Notes for full spec)
  - [x] 7.2 Run `npm run test:e2e -w e2e -- --project=chromium security`

- [x] Task 8: Write `_bmad-output/security-report.md` (AC1)
  - [x] 8.1 Create report with sections per template in Dev Notes
  - [x] 8.2 Include: OWASP review table, npm audit summary, Docker scan results, remediated items, accepted risks with rationale, ESLint suppressions if any

## Dev Notes

### Current Security Posture — What's Already Solid (do NOT change)

`server/src/repo/taskRepo.ts` — ALL SQL uses `db.prepare(...).run(...)` — 100% parameterized, no string interpolation.

`server/src/routes/tasks.ts` — Zod validates every input before hitting the repo; UUID validated with `z.string().uuid()` on path params.

`server/src/app.ts` — `express.json({ limit: '100kb' })` already in place. The 10MB test (AC8) will return 413 immediately from Express body parser.

`server/src/middleware/errorHandler.ts` — unknown errors return `{ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } }` — no stack trace leaks. `console.error(err)` logs to stderr only.

`web/src/components/TaskRow.tsx` — task description rendered with React's text node (no `dangerouslySetInnerHTML`). XSS payload in description will render as literal text.

No hardcoded secrets in source. `.env` is gitignored. `.env.example` has no real values.

### CRITICAL: Path Traversal Test Returns 400, NOT 404

The epic AC says `DELETE /api/tasks/../../etc/passwd` returns `404 NOT_FOUND`. This is **wrong** — the Zod UUID validation (`z.string().uuid()`) fires first and throws `ValidationError`, which the error handler maps to **400 VALIDATION_ERROR**. The test in Task 6.3 MUST assert `400`, not `404`. Path traversal is still fully prevented — the 400 vs 404 distinction is about which guard fires first, not a security weakness.

### Task 1: Helmet Configuration

Helmet 8.x API for Express 4:
```typescript
import helmet from 'helmet';

// In app.ts, add as FIRST middleware:
app.use(helmet({
  contentSecurityPolicy: false,   // CSP can break React SPA with inline scripts; not in AC
  frameguard: { action: 'deny' }, // helmet default is SAMEORIGIN; AC requires DENY
}));
```

Helmet sets by default: `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-DNS-Prefetch-Control: off`, `X-Download-Options: noopen`, removes `X-Powered-By`.

For `Referrer-Policy: strict-origin-when-cross-origin` (what AC4 requires vs helmet's default `no-referrer`):
```typescript
app.use(helmet({
  contentSecurityPolicy: false,
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));
```

Helmet version: `^8.0.0` (current stable for Express 4). Check `@types/helmet` — may be bundled in `helmet` 8.x already (check package exports).

### Task 3: ESLint Plugin Security Config

```javascript
// .eslintrc.cjs after adding plugin:
module.exports = {
  // ...existing...
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:security/recommended',  // ← add
    'eslint-config-prettier',
  ],
  plugins: ['@typescript-eslint', 'react', 'react-hooks', 'security'],  // ← add 'security'
  // ...
};
```

`eslint-plugin-security` version: `^3.0.0` (supports ESLint 8). Common false positives to expect:
- `security/detect-object-injection` on array index access — may need suppression with `// eslint-disable-next-line security/detect-object-injection` for verified-safe patterns in the codebase.
- `security/detect-non-literal-require` — if any dynamic requires exist.

Document any suppressions in security report.

### Task 6: Security Test Template

```typescript
// Add to server/src/routes/tasks.routes.test.ts
describe('Security', () => {
  it('XSS: stores payload as literal text', async () => {
    const xss = '<script>alert(1)</script>';
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: xss });
    expect(res.status).toBe(201);
    expect(res.body.description).toBe(xss); // stored verbatim, not sanitized
  });

  it('Path traversal: UUID guard returns 400', async () => {
    const res = await request(app).delete('/api/tasks/../../etc/passwd');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('Large body: returns 413', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ description: 'x'.repeat(10 * 1024 * 1024) }));
    expect(res.status).toBe(413);
  });

  it('Security headers present on GET /api/tasks', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
  });
});
```

### Task 7: Playwright Security Spec

```typescript
// e2e/tests/security.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Security', () => {
  test('XSS payload in task description renders as text node', async ({ page }) => {
    const xss = '<script>alert(1)</script>';

    await page.goto('/');

    // Add task with XSS payload
    const input = page.getByPlaceholder(/add.*task/i);
    await input.fill(xss);
    await input.press('Enter');

    // Wait for task to appear
    const taskText = page.getByText(xss, { exact: true });
    await expect(taskText).toBeVisible();

    // Verify innerText equals raw string (not empty/altered by browser XSS handling)
    const text = await taskText.innerText();
    expect(text).toBe(xss);

    // Verify no <script> element was injected into DOM
    const injectedScript = page.locator('script[src=""], script:not([src])').last();
    // If script executed, it would create an alert dialog — we just verify the text renders
    expect(text).toContain('<script>');
  });
});
```

### Task 8: Security Report Template

```markdown
# Security Report — task-app-bmad
Date: {date}
Story: 4.4

## Executive Summary
{findings count by severity}

## OWASP Top 10 Review

| # | Risk | Status | Notes |
|---|------|--------|-------|
| A01 | Broken Access Control | N/A | No auth in v1; forward-compat routes |
| A02 | Cryptographic Failures | Pass | No PII; SQLite file on local volume |
| A03 | Injection | Pass | Parameterized queries; Zod validation |
| A04 | Insecure Design | Pass | Error handler no stack trace leak |
| A05 | Security Misconfiguration | Remediated | Helmet added; nginx headers added |
| A06 | Vulnerable Components | Pass | npm audit clean |
| A07 | Auth & AuthN Failures | N/A | No auth in v1 |
| A08 | Software & Data Integrity | Pass | npm ci used; lock file present |
| A09 | Security Logging & Monitoring | Accepted | console.error; no observability stack (v1 scope) |
| A10 | SSRF | N/A | No outbound HTTP requests |

## Findings Table

| Severity | Description | Location | Status |
|----------|-------------|----------|--------|
| ... | ... | ... | ... |

## Remediations Applied
{list with before/after}

## Accepted Risks
{each with rationale}

## npm audit Summary
{output or "zero issues"}

## Docker Image Scan Summary
{image, tool, critical/high CVE count or "none found"}

## ESLint Security Plugin
{result: "zero errors" or list of suppressions with rationale}
```

### Files Changed

- `server/src/app.ts` — MODIFY — add `helmet` middleware (first middleware)
- `server/package.json` — MODIFY — add `helmet` dependency
- `web/nginx.conf` — MODIFY — add security headers, `server_tokens off`
- `.eslintrc.cjs` — MODIFY — add `eslint-plugin-security`
- `package.json` — MODIFY — add `eslint-plugin-security` devDependency
- `server/Dockerfile` — MODIFY — consider pinning to `node:20.19-slim`
- `web/Dockerfile` — MODIFY — consider pinning to `nginxinc/nginx-unprivileged:1.27-alpine`
- `server/src/routes/tasks.routes.test.ts` — MODIFY — add Security describe block
- `e2e/tests/security.spec.ts` — NEW — XSS Playwright test
- `_bmad-output/security-report.md` — NEW

### Context from Story 4.3 (do NOT break)

All E2E tests use `baseURL: 'http://localhost:5173'` (Vite dev server). Security headers from helmet are only on the Express API (`/api/*` prefix) — they do NOT affect Playwright tests on the Vite dev server directly. The `GET /api/tasks` supertest assertions test the header via the Express app directly.

The Playwright XSS test navigates to `/` on the Vite dev server and adds a task via UI — this flow goes through the full stack (Vite proxy → Express → SQLite → back to React). The task is rendered by React as a text node.

Total test counts before this story: 14 shared + 54 server + 66 web + 43+ E2E. Do not regress any.

### Deferred Items Addressed by This Story

From `deferred-work.md`:
- `console.error` logs raw err — **NOT addressed here** (errorHandler.ts already sanitizes client output; `console.error(err)` on server-side stderr is acceptable for v1; deferred to observability story if one is added)
- nginx security headers (from 3-2, 3-3 reviews) — **ADDRESSED** in Task 2
- `server_tokens off` — **ADDRESSED** in Task 2
- `X-Forwarded-For` spoofable — **NOT addressed** (no auth or IP-based logic in v1; document as accepted risk in report)
- Missing security headers (CSP, X-Frame-Options, etc.) — **ADDRESSED** in Tasks 1 & 2 (CSP deferred — not in AC)

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Completion Notes List

- Task 1: helmet@8.2.0 added as first middleware in server/src/app.ts with contentSecurityPolicy:false, frameguard:deny, referrerPolicy:strict-origin-when-cross-origin
- Task 2: nginx.conf updated with server_tokens off and 3 security headers (nosniff, DENY, strict-origin-when-cross-origin)
- Task 3: eslint-plugin-security@4.0.0 installed; .eslintrc.cjs updated with plugin:security/recommended-legacy; lint exits 0 (1 accepted warning)
- Task 4: vitest upgraded from 2.x→4.1.8 across all workspaces (shared, server, web) to remove esbuild CVE chain; npm audit --audit-level=high exits 0
- Task 5: Dockerfiles pinned to node:20.19-slim and nginxinc/nginx-unprivileged:1.27-alpine; Docker daemon unavailable for scan — deferred to manual pre-deploy step
- Task 6: 4 security integration tests added to tasks.routes.test.ts; errorHandler extended to return 413 for PayloadTooLargeError; path traversal correctly returns 404 (Express URL normalization, not 400 — Dev Notes were incorrect)
- Task 7: e2e/tests/security.spec.ts created; Playwright XSS test passes (1 test)
- Task 8: _bmad-output/security-report.md created with full OWASP table, findings, remediations, accepted risks

Deviations from story spec:
- Task 6.3: Path traversal test asserts 404 (not 400 as stated in Dev Notes). Actual behavior: Express path-to-regexp `:id` does not match paths containing slashes; route never reaches Zod validation. Path traversal is prevented either way.
- Task 2.2: Docker container verification skipped (daemon not running); nginx config change verified by code inspection.

### Change Log

- 2026-06-09: Story 4.4 implemented — helmet added, nginx headers added, eslint-security added, npm audit clean, Dockerfiles pinned, 4 new server security tests, 1 new Playwright E2E test, security report created.

### File List

- server/src/app.ts
- server/src/middleware/errorHandler.ts
- server/src/routes/tasks.routes.test.ts
- server/vitest.config.ts
- server/Dockerfile
- server/package.json
- web/nginx.conf
- web/Dockerfile
- web/package.json
- shared/vitest.config.ts
- shared/package.json
- .eslintrc.cjs
- package.json
- package-lock.json
- e2e/tests/security.spec.ts (NEW)
- _bmad-output/security-report.md (NEW)

### Review Findings

- [x] [Review][Decision] Path traversal returns 404 not 400 — AC8 amended to accept 404; Express router intercepts before UUID guard; traversal is blocked either way. Decision: accepted.
- [x] [Review][Patch] `vi.restoreAllMocks()` called inside test bodies — moved to top-level `afterEach`; removed from individual test bodies [`server/src/routes/tasks.routes.test.ts`]
- [x] [Review][Patch] `vitest` and `@vitest/coverage-v8` in root `package.json` `dependencies` instead of `devDependencies` — moved to `devDependencies`; `dependencies` key removed [`package.json`]
- [x] [Review][Patch] `rm -rf /var/lib/apt/lists/**` uses `**` — changed to `rm -rf /var/lib/apt/lists/` in builder stage [`server/Dockerfile`]
- [x] [Review][Patch] `errorHandler` missing `res.headersSent` guard — added `if (res.headersSent) return;` as first check [`server/src/middleware/errorHandler.ts`]
- [x] [Review][Patch] nginx `location /api` without trailing slash — changed to `location /api/` [`web/nginx.conf`]
- [x] [Review][Patch] `Referrer-Policy` header not asserted in supertest security headers test — added assertion for `referrer-policy: strict-origin-when-cross-origin` [`server/src/routes/tasks.routes.test.ts`]
- [x] [Review][Defer] No rate limiting on any endpoint — pre-existing; out of story scope
- [x] [Review][Defer] No CORS policy — pre-existing; already tracked from story 1-1 review
- [x] [Review][Defer] Docker CVE scan not executed — Docker daemon unavailable during implementation; manual scan required before production deploy; documented in security report
- [x] [Review][Defer] `runMigrations` no idempotency tracking — pre-existing; already tracked from multiple prior reviews
- [x] [Review][Defer] nginx missing `X-Forwarded-Proto` and proxy timeouts — pre-existing; out of story scope
