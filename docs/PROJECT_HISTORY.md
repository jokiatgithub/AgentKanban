# Project History

This document records the public-facing provenance and activity policy for AgenticKanban.

## Provenance Policy

AgenticKanban started as a private prototype. The public candidate is intentionally prepared from a clean source tree so private local history, credentials, and machine-specific deployment details do not become part of the public repository.

The project should not represent the following as public activity unless they actually happened:

- old commits
- external contributors
- users or customers
- production adoption
- issue discussions that did not happen
- releases that were not actually shipped

The project can and should show real activity through:

- small, reviewable commits
- concrete roadmap issues
- release notes
- design decisions
- test coverage improvements
- public-safe demos and screenshots

## Public Preparation Log

### 2026-06-01

- Prepared a clean public candidate repository from the current source tree.
- Added open-source docs: README, contribution guide, security policy, code of conduct, architecture, operating model, development notes, and roadmap.
- Added CI for Worker and dashboard checks.
- Added issue templates, pull request template, and dependency update configuration.
- Replaced deployment-specific Cloudflare configuration with placeholders.
- Expanded the roadmap into buildable phases with acceptance criteria.
- Added this changelog and project-history policy.

These entries describe real maintainer preparation work. They are not presented as public community history.

## Activity Strategy

The best way for this repository to look active is to make it actively useful.

Recommended maintainer rhythm:

1. Open issues from the roadmap with clear acceptance criteria.
2. Keep changes small enough to review.
3. Link each pull request to a roadmap item or bug.
4. Add tests before adding more autonomous behavior.
5. Write release notes when a local demo loop is genuinely working.

Good first real history:

- `workflow-core`: extracted transition rules and tests
- `demo-loop`: local D1 reset and demo fixture import
- `dashboard-creation`: task creation UI from the kanban board
- `heartbeat-observability`: run IDs and structured heartbeat outcomes
- `public-demo`: screenshots, demo script, and first tagged release

## First Release Bar

The first tagged release should wait until:

- local setup is documented and repeatable
- demo data can be reset safely
- workflow transition rules have tests
- the dashboard can create and inspect tasks
- the repo has no real credentials, deployment IDs, or private data
- known limitations are written plainly
