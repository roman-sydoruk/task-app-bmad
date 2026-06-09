---
title: PRD Addendum — Todo App
status: draft
created: 2026-06-08
updated: 2026-06-08
---

# Todo App — PRD Addendum

Technical depth and downstream context that does not belong in the capability-only PRD body. Inputs for the architecture / solution-design step.

## Proposed Tech Stack (starting assumption)

User-supplied preference. Recorded here as the starting point; the architecture step may refine.

- **Frontend:** React + Vite.
- **Backend:** Node.js + Express.
- **Persistence:** SQLite.

Rationale: a small, conventional, easy-to-run full-stack with low operational overhead — fits the hobby/learning stakes and the simplicity/maintainability goal (NFR3). SQLite gives durable persistence (FR8) with no separate database server to operate.

## Extensibility notes (supports NFR4)

- Keep the API surface resource-oriented around `tasks` so an auth layer and a `user_id` ownership column can be added later without reshaping endpoints.
- A single-file SQLite schema can later migrate to a hosted DB if multi-user is pursued; keep schema migrations explicit rather than relying on ad-hoc table creation.
- Avoid baking "single global list" assumptions into the frontend data layer that would block per-user scoping later.

## Deferred / to-decide (downstream)

- Task ordering policy (newest-first vs. active-above-completed) — UX step.
- Max description length and validation rules — UX / architecture.
- Inline-edit interaction details — UX step.
