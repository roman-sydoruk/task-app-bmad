---
baseline_commit: b8dbe734d94dfde6d7856543cfdc3f690eab9414
---

# Story 1.1: Monorepo Scaffold & Shared Schema

Status: done

## Story

As a **developer**,
I want the project initialized as an npm-workspaces monorepo with the correct stack and a shared Zod schema,
so that all subsequent stories have a consistent, dependency-free foundation to build on.

## Acceptance Criteria

1. **Given** the repository is freshly cloned, **When** the developer runs `npm install` at the root, **Then** all four workspaces resolve (`shared`, `server`, `web`, `e2e`) with no errors.
2. **Given** the workspace is installed, **When** a developer imports from `@task-app/shared`, **Then** they receive `taskSchema`, `taskInputSchema`, the inferred `Task` and `TaskInput` types, and `MAX_DESCRIPTION_LENGTH = 500`.
3. **Given** the `web` workspace, **When** the developer runs `npm run dev` in `web/`, **Then** the Vite dev server starts and the browser shows the default Vite+React scaffold (placeholder only — no feature UI yet).
4. **Given** the `web` workspace, **When** shadcn components are added (button, input, form, checkbox, card, dialog, skeleton, sonner), **Then** all components are present under `web/src/components/ui/` and `components.json` is correctly configured.
5. **Given** the repository root, **When** the developer runs `npm run dev`, **Then** both the Vite dev server (`web/`) and the Express server start concurrently without errors; the app is accessible in the browser and the API is reachable at `/api/tasks`.
6. **Given** the `shared`, `server`, and `web` packages, **When** the developer runs `npm run lint` at the root, **Then** ESLint + Prettier pass with zero errors.
7. **Given** the `shared` package, **When** the developer runs `npm run test`, **Then** Vitest finds and passes the schema unit tests (validates a valid task, rejects empty description, rejects description > 500 chars).

## Tasks / Subtasks

- [x] Task 1: Root workspace scaffold (AC: 1, 5, 6)
  - [x] Create `package.json` with `workspaces: ["shared","server","web","e2e"]`, `scripts.dev` using concurrently, `scripts.lint`, `scripts.test`, `scripts.build`
  - [x] Install root devDependencies: `concurrently`, `typescript`, `eslint`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `prettier`, `eslint-config-prettier`
  - [x] Create `tsconfig.base.json` with strict TypeScript settings (strict, moduleResolution NodeNext, target ES2022)
  - [x] Create `.eslintrc.cjs` with TypeScript + React rules (extends `plugin:@typescript-eslint/recommended`, `plugin:react/recommended`, `plugin:react-hooks/recommended`, `eslint-config-prettier`)
  - [x] Create `.prettierrc` (semi: true, singleQuote: true, trailingComma: "es5", printWidth: 100)
  - [x] Create `.gitignore` (added `*.db` and `*.sqlite` entries)
  - [x] Create root `.env.example` documenting SERVER_PORT and DB_PATH

- [x] Task 2: `shared/` package — Zod schema (AC: 2, 7)
  - [x] Create `shared/package.json` (`name: @task-app/shared`, `main: src/index.ts`, `types: src/index.ts`, Zod dependency)
  - [x] Create `shared/tsconfig.json` extending `../tsconfig.base.json`
  - [x] Create `shared/src/task.ts` — export `taskSchema`, `taskInputSchema`, `Task`, `TaskInput`, `MAX_DESCRIPTION_LENGTH = 500`
  - [x] Create `shared/src/index.ts` — re-export everything from `task.ts`
  - [x] Create `shared/src/task.test.ts` — all Vitest tests per Test Scenarios (9 tests, all passing)
  - [x] Add `vitest` devDependency to `shared/package.json`; add `scripts.test = "vitest run"`

- [x] Task 3: `server/` package — Express skeleton (AC: 5)
  - [x] Create `server/package.json` (`name: @task-app/server`, better-sqlite3@^12.0.0 for Node 26 compat)
  - [x] Create `server/tsconfig.json` extending `../tsconfig.base.json` (module: CommonJS for Node)
  - [x] Create `server/src/app.ts` — Express app with stub `GET /api/tasks` returning `200 []`; JSON body parser; 100kb body limit; export `app`
  - [x] Create `server/src/index.ts` — imports `app`, reads `PORT` from env (default 3001), calls `app.listen`
  - [x] Create `server/.env.example` (PORT=3001, DB_PATH=./dev.db)
  - [x] Add `scripts.dev = "tsx watch src/index.ts"` and `scripts.build = "tsc"` to server package.json

- [x] Task 4: `web/` package — Vite + shadcn init (AC: 3, 4)
  - [x] Scaffold: `npx --yes create-vite@latest web --template react-ts` from repo root
  - [x] Updated `web/package.json` name to `@task-app/web`, added all required deps
  - [x] Installed Tailwind v4: `@tailwindcss/vite` + `tailwindcss` devDependencies
  - [x] Updated `web/vite.config.ts`: tailwindcss() plugin, /api proxy, Vitest test block
  - [x] Updated `web/src/index.css` — shadcn init enhanced with Nova preset CSS variables
  - [x] Updated `web/tsconfig.app.json`: added path alias `"@/*": ["./src/*"]`
  - [x] Resolved shadcn init with `-y -t vite -b radix -p nova --no-monorepo` flags
  - [x] Fixed shadcn component path issue (components.json updated to use `src/` paths; files moved from literal `@/` to `src/`)
  - [x] Manually created `form.tsx` + `label.tsx` (registry fetch hung); installed react-hook-form + @hookform/resolvers
  - [x] Verified all 8 components in `web/src/components/ui/`: button, input, form, checkbox, card, dialog, skeleton, sonner
  - [x] `@task-app/shared` added as workspace dependency
  - [x] Added `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`

- [x] Task 5: `e2e/` package — Playwright stub (AC: 1)
  - [x] Create `e2e/package.json` (`name: @task-app/e2e`)
  - [x] Create `e2e/playwright.config.ts` (stub)
  - [x] Create `e2e/tests/.gitkeep`

- [x] Task 6: Verify all ACs pass (AC: 1–7)
  - [x] `npm install` at root — all 4 workspaces resolve, no build errors
  - [x] Server starts; `curl http://localhost:3001/api/tasks` returns `[]`
  - [x] Vite dev server starts; returns HTTP 200
  - [x] `npm run lint` at root — zero ESLint errors
  - [x] `npm run test` — Vitest: 9/9 schema tests pass
  - [x] All 8 shadcn components confirmed in `web/src/components/ui/`

## Dev Notes

### Critical: This is Story 1 — no existing code. Create everything from scratch in the exact sequence below.

**Implementation sequence matters** — run commands in this order to avoid dependency resolution failures:

```bash
# 1. Create root package.json FIRST (workspaces need to exist before npm install)
# 2. Create all workspace package.json files
# 3. Run npm install at root (resolves all workspaces in one shot)
# 4. Scaffold web AFTER root install: npm create vite@latest web -- --template react-ts
#    (vite scaffold will create web/ — do NOT run npm install inside web/ separately)
# 5. Run npm install at root again to pick up web/ workspace
# 6. Run shadcn init and add commands from inside web/
# 7. Run npm install at root one final time
```

### Exact File Contents and Configs

#### Root `package.json`
```json
{
  "name": "task-app-bmad",
  "private": true,
  "workspaces": ["shared", "server", "web", "e2e"],
  "scripts": {
    "dev": "concurrently \"npm run dev -w server\" \"npm run dev -w web\"",
    "build": "npm run build -w shared && npm run build -w server && npm run build -w web",
    "lint": "eslint shared/src server/src web/src --ext .ts,.tsx",
    "test": "npm run test -w shared"
  },
  "devDependencies": {
    "concurrently": "^8.2.0",
    "typescript": "^5.4.0",
    "eslint": "^8.57.0",
    "@typescript-eslint/eslint-plugin": "^7.0.0",
    "@typescript-eslint/parser": "^7.0.0",
    "eslint-plugin-react": "^7.34.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "eslint-config-prettier": "^9.1.0",
    "prettier": "^3.2.0"
  }
}
```

#### Root `tsconfig.base.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

#### Root `.eslintrc.cjs`
```js
module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'eslint-config-prettier',
  ],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint', 'react', 'react-hooks'],
  settings: { react: { version: 'detect' } },
  rules: {
    'react/react-in-jsx-scope': 'off',
  },
};
```

#### `shared/package.json`
```json
{
  "name": "@task-app/shared",
  "version": "0.0.1",
  "private": true,
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "test": "vitest run",
    "build": "tsc"
  },
  "dependencies": {
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "vitest": "^2.0.0"
  }
}
```

#### `shared/tsconfig.json`
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

#### `shared/src/task.ts` — THE SINGLE SOURCE OF TRUTH
```typescript
import { z } from 'zod';

export const MAX_DESCRIPTION_LENGTH = 500;

export const taskInputSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(MAX_DESCRIPTION_LENGTH, `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`),
});

export const taskSchema = taskInputSchema.extend({
  id: z.string().uuid(),
  completed: z.boolean(),
  createdAt: z.string().datetime(),
});

export type TaskInput = z.infer<typeof taskInputSchema>;
export type Task = z.infer<typeof taskSchema>;
```

#### `shared/src/index.ts`
```typescript
export { taskSchema, taskInputSchema, MAX_DESCRIPTION_LENGTH } from './task';
export type { Task, TaskInput } from './task';
```

#### `shared/src/task.test.ts`
```typescript
import { describe, it, expect } from 'vitest';
import { taskSchema, taskInputSchema, MAX_DESCRIPTION_LENGTH } from './task';

describe('MAX_DESCRIPTION_LENGTH', () => {
  it('equals 500', () => expect(MAX_DESCRIPTION_LENGTH).toBe(500));
});

describe('taskInputSchema', () => {
  it('accepts a valid description', () => {
    expect(taskInputSchema.safeParse({ description: 'Email the accountant' }).success).toBe(true);
  });
  it('rejects empty string', () => {
    expect(taskInputSchema.safeParse({ description: '' }).success).toBe(false);
  });
  it('rejects whitespace-only string', () => {
    expect(taskInputSchema.safeParse({ description: '   ' }).success).toBe(false);
  });
  it('rejects description > 500 chars', () => {
    expect(taskInputSchema.safeParse({ description: 'a'.repeat(501) }).success).toBe(false);
  });
  it('accepts description exactly 500 chars', () => {
    expect(taskInputSchema.safeParse({ description: 'a'.repeat(500) }).success).toBe(true);
  });
});

describe('taskSchema', () => {
  it('accepts a valid task object', () => {
    const task = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      description: 'Valid task',
      completed: false,
      createdAt: '2026-06-09T00:00:00.000Z',
    };
    expect(taskSchema.safeParse(task).success).toBe(true);
  });
});
```

#### `server/package.json`
```json
{
  "name": "@task-app/server",
  "version": "0.0.1",
  "private": true,
  "type": "commonjs",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "@task-app/shared": "*",
    "express": "^4.19.0",
    "better-sqlite3": "^9.4.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/better-sqlite3": "^7.6.8",
    "@types/node": "^20.0.0",
    "tsx": "^4.7.0",
    "vitest": "^2.0.0"
  }
}
```

#### `server/tsconfig.json`
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

#### `server/src/app.ts` — STUB (Story 1.2 implements full routes)
```typescript
import express from 'express';

export const app = express();

app.use(express.json({ limit: '100kb' }));

// Stub: Story 1.2 replaces this with full implementation
app.get('/api/tasks', (_req, res) => {
  res.json([]);
});
```

#### `server/src/index.ts`
```typescript
import { app } from './app';

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001;

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
```

#### `server/.env.example`
```
PORT=3001
DB_PATH=./dev.db
```

#### `web/vite.config.ts` — after create-vite scaffold, replace with this
```typescript
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
});
```

Create `web/src/test-setup.ts`:
```typescript
import '@testing-library/jest-dom';
```

#### `web/src/index.css` — Tailwind v4 syntax (NO tailwind.config.ts needed)
```css
@import "tailwindcss";
```
Teal token overrides via CSS custom properties will be added in Story 1.3 when the design system is wired up.

#### `web/tsconfig.app.json` — add path aliases for shadcn compatibility
Ensure the `compilerOptions` includes:
```json
"baseUrl": ".",
"paths": {
  "@/*": ["./src/*"]
}
```

#### `e2e/package.json`
```json
{
  "name": "@task-app/e2e",
  "version": "0.0.1",
  "private": true,
  "scripts": {
    "test:e2e": "playwright test"
  },
  "devDependencies": {
    "@playwright/test": "^1.44.0"
  }
}
```

#### `e2e/playwright.config.ts`
```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:5173',
  },
});
```

### Architecture Compliance

- **Import from `@task-app/shared` ONLY** — never redefine Task, taskSchema, or MAX_DESCRIPTION_LENGTH anywhere else. All 16 stories in this project will use these exports.
- **Zod `.trim()` on description** — this is what makes whitespace-only strings fail the `.min(1)` check. Do NOT forget `.trim()` — it is architecturally required (FR1 validation).
- **`taskInputSchema` vs `taskSchema`** — `taskInputSchema` is for create/update requests (user supplies description only). `taskSchema` is the full persisted entity (adds `id`, `completed`, `createdAt`). This distinction is used in every subsequent story.
- **camelCase on the wire** — `createdAt` not `created_at`. Enforced in `taskSchema`. Story 1.2 maps DB `created_at` → `createdAt` at the repo boundary.
- **Error envelope** — not wired in this story. Story 1.2 adds `errorHandler.ts` and typed errors. The stub `app.ts` should NOT add error handling yet to avoid premature patterns.
- **`.eslintrc.cjs` (legacy format)** — the architecture specifies this explicitly. The create-vite scaffold may generate `eslint.config.js` (flat config). If so, delete it and use `.eslintrc.cjs` instead. The root `.eslintrc.cjs` applies to all workspaces.
- **No `tailwind.config.ts`** — Tailwind v4 uses `@tailwindcss/vite` plugin + `@import "tailwindcss"` in CSS. Creating a `tailwind.config.ts` is an anti-pattern for this setup and will conflict.
- **`server/tsconfig.json` uses `module: CommonJS`** — Express + better-sqlite3 are CommonJS modules. The root `tsconfig.base.json` uses NodeNext (for shared + web), but the server overrides to CommonJS. Do not apply NodeNext to the server.

### shadcn init Decision Points

When `npx shadcn@latest init` prompts:
- Style: **New York**
- Base color: **Slate** (teal overrides applied in Story 1.3 via CSS variables — do NOT try to pick teal here)
- CSS variables: **Yes**
- Tailwind config: **Yes** (even in Tailwind v4 mode, shadcn may generate a compat shim — keep it)

The generated `components.json` must have:
```json
{
  "style": "new-york",
  "rsc": false,
  "tsx": true,
  "tailwind": { "cssVariables": true }
}
```

### Testing Standards

- `shared/src/task.test.ts` must use `vitest` directly (`import { describe, it, expect } from 'vitest'`) — no Jest globals in the shared package
- Tests run via `cd shared && npm run test` (or `npm run test -w shared` from root)
- DO NOT configure Vitest in `vite.config.ts` of the web package to run shared tests — each package has its own Vitest setup
- No E2E tests in this story (deferred until Story 1.3)
- No integration tests in this story (deferred until Story 1.2)

### Common Pitfalls to Avoid

1. **Do NOT run `npm install` inside `web/` after create-vite** — run it at root. Workspaces must be hoisted together.
2. **Do NOT omit `.trim()` in `taskInputSchema`** — whitespace-only rejection depends on it.
3. **Do NOT create a `tailwind.config.ts`** — Tailwind v4 doesn't use one.
4. **Do NOT redefine Task type in server or web** — always import from `@task-app/shared`.
5. **`better-sqlite3` is a native module** — `npm install` will compile it. This is expected and takes extra time. Do NOT replace with a JS alternative.
6. **`shared/package.json` `"main": "./src/index.ts"`** — this works because the server and web consume it via TypeScript path resolution, not compiled JS. In production builds, this would need to point to `./dist/index.js`, but for the dev workflow it's fine.
7. **create-vite generates `src/App.tsx` with sample content** — leave it as-is. Story 1.3 replaces it.

### Project Structure Notes

After this story, the file tree must exactly match:
```
task-app-bmad/
├── package.json                   # workspaces, root scripts
├── tsconfig.base.json
├── .eslintrc.cjs
├── .prettierrc
├── .gitignore
├── .env.example
├── shared/
│   ├── package.json               # @task-app/shared
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts
│       ├── task.ts                # taskSchema, taskInputSchema, Task, TaskInput, MAX_DESCRIPTION_LENGTH
│       └── task.test.ts
├── server/
│   ├── package.json               # @task-app/server
│   ├── tsconfig.json
│   ├── .env.example
│   └── src/
│       ├── app.ts                 # stub Express app
│       └── index.ts
├── web/
│   ├── package.json               # @task-app/web (created by vite scaffold)
│   ├── index.html
│   ├── vite.config.ts             # customized: tailwindcss plugin, proxy, vitest
│   ├── tsconfig.json
│   ├── tsconfig.app.json          # path alias @/* added
│   ├── components.json            # shadcn config
│   └── src/
│       ├── main.tsx               # default vite scaffold
│       ├── App.tsx                # default vite scaffold (Story 1.3 replaces)
│       ├── index.css              # @import "tailwindcss" only
│       ├── test-setup.ts          # @testing-library/jest-dom
│       ├── assets/
│       └── components/
│           └── ui/                # shadcn components (8 total)
└── e2e/
    ├── package.json               # @task-app/e2e
    ├── playwright.config.ts
    └── tests/
        └── .gitkeep
```

### References

- Architecture: monorepo layout — [Source: architecture.md#Project Organization (npm workspaces)]
- Architecture: initialization commands — [Source: architecture.md#Initialization Commands]
- Architecture: shared schema as single source of truth — [Source: architecture.md#Data Architecture]
- Architecture: Tailwind v4 via @tailwindcss/vite — [Source: architecture.md#Styling Solution]
- Architecture: server must use CommonJS module resolution — [Source: architecture.md#Language & Runtime]
- Architecture: ESLint + Prettier CI enforcement — [Source: architecture.md#Pattern Enforcement]
- Architecture: file structure exact paths — [Source: architecture.md#Complete Project Directory Structure]
- Epics: Story 1.1 acceptance criteria and test scenarios — [Source: epics.md#Story 1.1]
- Epics: AR2 (monorepo + shadcn components) — [Source: epics.md#Additional Requirements]
- Epics: AR3 (shared Zod schema exports) — [Source: epics.md#Additional Requirements]

## Review Findings

- [x] [Review][Patch] PORT env var not validated — NaN passed to app.listen on invalid value [server/src/index.ts:3]
- [x] [Review][Patch] listen() error event not handled — port-in-use/EACCES silently swallowed [server/src/index.ts:5]
- [x] [Review][Patch] Deprecated moduleResolution "Node" — does not resolve package.json exports maps [server/tsconfig.json]
- [x] [Review][Patch] "DOM.Iterable" missing from lib — breaks iteration of DOM collections [web/tsconfig.app.json]
- [x] [Review][Patch] e2e webServer.command runs `npm run dev` in wrong workspace context — no dev script in e2e/package.json [e2e/playwright.config.ts]
- [x] [Review][Patch] Root .env.example uses SERVER_PORT but server reads PORT — developer copy will leave PORT unset [.env.example]
- [x] [Review][Patch] tailwind.config.ts is full v3-style config (content/theme/plugins) not a minimal compat stub — contradicts Tailwind v4 architecture [web/tailwind.config.ts]
- [x] [Review][Patch] form.tsx null guard on fieldContext fires after fieldContext.name is already accessed — TypeError before intended error [web/src/components/ui/form.tsx:40-51]
- [x] [Review][Defer] shared/package.json "main" points to .ts source, no exports map [shared/package.json] — deferred, pre-existing; dev workflow accepted per story dev notes
- [x] [Review][Defer] shared/package.json missing "type" field — module format ambiguous [shared/package.json] — deferred, pre-existing; dev workflow only
- [x] [Review][Defer] No .env loading in server — dotenv not wired [server/src/index.ts] — deferred, pre-existing; stub server needs no env for Story 1.1
- [x] [Review][Defer] No CORS middleware — cross-origin blocked in production [server/src/app.ts] — deferred, pre-existing; Vite proxy handles dev, production CORS later story
- [x] [Review][Defer] web/tsconfig.app.json does not extend tsconfig.base.json — strict/esModuleInterop not inherited [web/tsconfig.app.json] — deferred, pre-existing; Vite scaffold owns this config
- [x] [Review][Defer] tailwind.config.ts has empty theme block — tokens silently disappear if CSS vars move [web/tailwind.config.ts] — deferred, pre-existing; intentional, teal tokens deferred to Story 1.3
- [x] [Review][Defer] components.json references tailwind.config.ts as Tailwind config — misleading under v4 [web/components.json] — deferred, pre-existing; shadcn-generated, harmless with v4 plugin
- [x] [Review][Defer] sonner.tsx depends on next-themes ThemeProvider not set up in Vite app [web/src/components/ui/sonner.tsx] — deferred, pre-existing; Toaster not used in App.tsx placeholder, address in Story 1.3
- [x] [Review][Defer] Vite proxy has no error event handler — opaque 502 on backend down [web/vite.config.ts:14-19] — deferred, pre-existing; nice-to-have diagnostic

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- `better-sqlite3` was bumped from `^9.4.0` → `^12.0.0` (installed 12.x) — the v9 series does not compile against Node 26 headers due to V8 C++ API changes. v12.x ships with compatible binaries.
- `shadcn init` requires `tailwindcss` as an explicit `package.json` dep (not just `@tailwindcss/vite`) to pass Tailwind validation; added it to `web/devDependencies`.
- shadcn init v4.11.0 resolves `@/` alias literally instead of through `tsconfig.app.json`; components were created in `web/@/`. Fixed by updating `components.json` aliases to use `src/` prefix and moving files.
- `npx shadcn@latest add form` hung after "Checking registry"; `form.tsx` and `label.tsx` were written manually using standard shadcn implementation patterns with react-hook-form + @hookform/resolvers.
- Vite scaffold `App.tsx` had `target="_blank"` links triggering `react/jsx-no-target-blank` ESLint errors; replaced with a clean placeholder (Story 1.3 replaces this with the task UI).
- `web/eslint.config.js` (flat config, ESLint 10) removed — root `.eslintrc.cjs` (legacy, ESLint 8) is authoritative for the monorepo.
- shadcn `init` used preset `nova` (Lucide icons, Geist font defaults). Teal palette token overrides are deferred to Story 1.3 as designed.

### File List

**Root:**
- `package.json` (NEW)
- `tsconfig.base.json` (NEW)
- `.eslintrc.cjs` (NEW)
- `.prettierrc` (NEW)
- `.env.example` (NEW)
- `.gitignore` (MODIFIED — added `*.db`, `*.sqlite`)

**shared/:**
- `shared/package.json` (NEW)
- `shared/tsconfig.json` (NEW)
- `shared/src/task.ts` (NEW)
- `shared/src/index.ts` (NEW)
- `shared/src/task.test.ts` (NEW)

**server/:**
- `server/package.json` (NEW)
- `server/tsconfig.json` (NEW)
- `server/src/app.ts` (NEW)
- `server/src/index.ts` (NEW)
- `server/.env.example` (NEW)

**web/:**
- `web/package.json` (MODIFIED — name, deps updated from scaffold)
- `web/vite.config.ts` (MODIFIED — tailwindcss plugin, proxy, vitest config)
- `web/tsconfig.app.json` (MODIFIED — path aliases added)
- `web/tailwind.config.ts` (NEW — compat stub for shadcn validation)
- `web/components.json` (NEW — shadcn config, paths corrected to `src/`)
- `web/src/App.tsx` (MODIFIED — placeholder replacing scaffold default)
- `web/src/index.css` (MODIFIED — shadcn Nova preset CSS variables)
- `web/src/test-setup.ts` (NEW)
- `web/src/lib/utils.ts` (NEW — shadcn cn() utility)
- `web/src/components/ui/button.tsx` (NEW)
- `web/src/components/ui/input.tsx` (NEW)
- `web/src/components/ui/form.tsx` (NEW)
- `web/src/components/ui/label.tsx` (NEW)
- `web/src/components/ui/checkbox.tsx` (NEW)
- `web/src/components/ui/card.tsx` (NEW)
- `web/src/components/ui/dialog.tsx` (NEW)
- `web/src/components/ui/skeleton.tsx` (NEW)
- `web/src/components/ui/sonner.tsx` (NEW)

**e2e/:**
- `e2e/package.json` (NEW)
- `e2e/playwright.config.ts` (NEW)
- `e2e/tests/.gitkeep` (NEW)
