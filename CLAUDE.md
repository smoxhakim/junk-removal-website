## Project rules

**Scope**
- Read ARCHITECTURE.md (stack, data model, roadmap) and TODO.md (task status) before implementing; PRD.md holds product intent.
- Implement only the current task's scope. No tables, routes or integrations from later phases.

**No fake data**
- No fake data and no fake success responses in production code paths.
- Business facts the owner has not supplied (phone, address, license, reviews, prices) are never invented. Use clearly marked placeholders driven from the database or config.
- Outside test fixtures, the dev seed (`npm run db:seed`) is the only place fictional business data lives. It is local-only, and all its values are replaced when the owner supplies real ones.

**Design system**
- Read DESIGN.md before any visual or UI work. It is the spec for tokens, fonts, layout, components and motion; `/dev/design-system` (dev server only) shows the built system.
- When existing code does not match DESIGN.md, flag it in your report instead of copying it or silently fixing it outside the task.

**Git workflow**
- One feature branch per task, created from the latest `origin/main`.
- Commit and push the branch, report branch, commit hash, changes and verification, then stop and wait for approval.
- Never commit or push to `main`, never open or merge a pull request, never enable auto-merge, never force-push. The owner opens and merges all PRs.

**Verification once before every push**
- `npx prisma validate`, `npx prisma migrate status`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- DB tests must run, not skip: the local database below must be running and `.env` must point at it. Confirm `npm test` reports 0 skipped. Never set `ALLOW_DB_WRITE_TESTS`. If the local database can't be started, stop and report.
- Run the set once per push, not after every commit. If `/review` edits anything, re-run all verification commands before pushing.

**Local database**
- Docker container `junk-removal-postgres` (PostgreSQL 17) on host port 5433, bound to 127.0.0.1 only, volume `junk-removal-pgdata`. If it is stopped: `docker start junk-removal-postgres`. Setup details are in README.md.
- Port 5432 belongs to another project and must not be touched.
- `.env` is never committed.

**TODO.md** is updated only when a task is verified, on that task's branch.

**gstack** (installed globally at `~/.claude/skills/gstack`)
- Allowed: `/plan-eng-review`, `/design-consultation` and `/plan-design-review` (design work), `/review`, `/qa-only` and `/browse` (checking pages in a real browser).
- `/review` and `/plan-eng-review` are used only when the task prompt asks for them. The scope of a `/qa-only` run (pages, widths, themes) is set by the task prompt.
- Forbidden in this repo: `/ship` (Claude Code built-in), `/gstack-ship` (gstack), `/land-and-deploy`, `/setup-deploy`, `/canary`, and any skill or command that opens a PR, merges or deploys.
- `/qa` is not used because it commits fixes on its own; use `/qa-only` and report.
- `/browse` and `/qa-only` are used only against the local dev server (http://localhost:3000 or http://127.0.0.1:3000), never against any other site, and never to sign in anywhere. If `/browse` requires opening the Aside app, ask the owner first.
- Any gstack skill not listed as Allowed is not used (this includes `/design-review`, which also commits fixes on its own).
- gstack's skill-routing hook may suggest skills; a suggestion never overrides this allow-list.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
