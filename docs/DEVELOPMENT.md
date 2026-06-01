# Development Notes

This page collects practical context for contributors who want to change the code rather than only run the demo.

## Repository Layout

```text
src/          Worker API, scheduler, environment types
container/    Cloudflare Container runtime and heartbeat server
agents/       Source Markdown files for agent personalities and instructions
scripts/      Config generation, seed data, and API flow test
schema.sql    D1 database schema
ui/           React dashboard
snapshots/    Public-safe example state
docs/         Project documentation
```

## Generated Files

`src/agent-configs.ts` is generated from `agents/*`.

After changing any agent files, run:

```bash
npm run build:agents
```

Do not edit `src/agent-configs.ts` directly unless you are debugging generation output.

## Local Checks

Root:

```bash
npm run build:agents
npm run typecheck
npm run db:demo:reset:local
npm audit
```

Dashboard:

```bash
cd ui
npm run lint
npm run build
npm audit
```

## Local Demo Data

Use the curated snapshot fixtures to rebuild a useful local D1 demo state:

```bash
npm run db:demo:reset:local
```

The command is local-only. It applies `schema.sql`, clears the demo tables, and
imports `snapshots/agents.json`, `snapshots/goals.json`, `snapshots/tasks.json`,
all comment and document snapshot files, and `snapshots/activity.json`.

Snapshot fixtures must stay public-safe. Do not add customer data, production
database IDs, real deployment values, or environment file contents.

## Useful API Smoke Test

With the Worker running and D1 seeded:

```bash
npm run test:flow -- http://localhost:8787 your-local-api-secret
```

This walks a sample task through:

```text
backlog -> todo -> in_progress -> peer_review -> review -> approved -> done
```

## Safety Checklist

Before committing:

- `git status --short` only shows intended files
- no `.env` or `.dev.vars` files are staged
- examples use placeholders, not real secrets
- snapshots do not contain private customer data
- UI changes still pass `npm run lint` and `npm run build`

## Contributor-Friendly Areas

- `src/orchestrator/scheduler.ts`: small and easy to test
- `src/types.ts`: good place to understand domain concepts
- `ui/src/components/*`: dashboard UI slices
- `scripts/test-flow.sh`: current end-to-end API smoke test
- `docs/*`: sensemaking, setup, and roadmap material
