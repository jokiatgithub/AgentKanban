# Contributing

AgenticKanban is an early-stage project. The best contributions make the system easier to understand, safer to run, or more useful as a working multi-agent kanban.

## Good First Contributions

- Improve documentation where the runtime is confusing.
- Add small tests around workflow rules, scheduling, or API behavior.
- Tighten dashboard states, empty states, and error messages.
- Improve local development setup without requiring new hosted services.
- Turn roadmap items into small, reviewable pull requests.

## Local Setup

Install root dependencies:

```bash
npm install
```

Install dashboard dependencies:

```bash
cd ui
npm install
```

Copy environment examples before running anything locally:

```bash
cp .env.example .env
cp ui/.env.example ui/.env
```

Use placeholders or local-only secrets. Never commit `.env`, `.dev.vars`, API keys, bearer tokens, or exported customer data.

## Checks

Run these before opening a pull request:

```bash
npm run build:agents
npm run typecheck
npm audit
```

And for the dashboard:

```bash
cd ui
npm run lint
npm run build
npm audit
```

## Pull Request Expectations

- Keep changes scoped and explain the reason for the change.
- Include screenshots or short recordings for dashboard UI changes.
- Update docs when behavior, setup, or operations change.
- Avoid adding dependencies unless the repo clearly benefits from them.
- Check that generated files, snapshots, and examples do not contain secrets.

## Project Direction

Before larger changes, read:

- [Operating Model](docs/OPERATING_MODEL.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)

These docs are the shared context for why the project is shaped this way.
