# Roadmap

This is a maintainer-authored roadmap based on the current codebase. It is a proposal for what to build next, not a claim about existing public users, outside demand, or past community activity.

The product direction is simple: make AgenticKanban easier to run locally, easier to inspect, and safer to let agents touch.

## 0.1 Public-Ready Foundation

Status: in progress

Goal: make the repository understandable and safe to evaluate.

- [x] Add README and setup guidance
- [x] Add CI for Worker typecheck and dashboard build
- [x] Publish from a clean source tree with placeholder-only env examples
- [x] Add contribution, security, architecture, and operating-model docs
- [x] Add issue templates and dependency update policy
- [ ] Add public-safe screenshots or a short dashboard demo clip
- [ ] Add a public-safe demo dataset that can be reset locally
- [ ] Cut the first tagged release once local setup is repeatable

Acceptance bar:

- A new developer can understand the project in 15 minutes.
- Local setup does not require production credentials.
- Security-sensitive deployment values are placeholders or docs-only examples.

## 0.2 Trustworthy Workflow Core

Goal: make task behavior testable outside the dashboard.

Build next:

- [ ] Extract task transition rules into a dedicated module
- [ ] Add tests for valid transitions across all workflow states
- [ ] Add tests for invalid transitions and permission failures
- [ ] Add tests for peer-review approval gates
- [ ] Add tests for Jon-only approval and human-only completion
- [ ] Add typed request validation for task, goal, comment, and document writes

Why this matters:

The workflow rules are the trust boundary between humans, agents, and the UI. They should be easy to test without starting Cloudflare services.

Acceptance bar:

- Workflow rules can be imported and tested as plain TypeScript.
- Every blocked transition returns a predictable error.
- UI and agent requests cannot bypass server-side state rules.

## 0.3 Local Demo Loop

Goal: make the project useful before deploying Cloudflare infrastructure.

Build next:

- [ ] Document local D1 setup end-to-end
- [ ] Add a local seed/demo reset command
- [ ] Make curated snapshots importable as demo data
- [ ] Add a mock heartbeat runner for one agent
- [ ] Add local troubleshooting docs for Wrangler, D1, auth, and dashboard connectivity
- [ ] Add a single-command "demo check" that proves Worker, D1, and dashboard basics

Why this matters:

Open-source projects earn trust when people can see the idea working quickly. A local demo loop reduces the need for real API keys and real Cloudflare resources during evaluation.

Acceptance bar:

- A contributor can reset demo data without touching production D1.
- The dashboard shows meaningful goals, tasks, activity, and documents from fixtures.
- At least one mock heartbeat writes a visible, inspectable result.

## 0.4 Dashboard Supervision

Goal: make the dashboard feel like an operator console, not a passive viewer.

Build next:

- [ ] Add task creation from the kanban board
- [ ] Add document creation and editing from task detail
- [ ] Add filters for agent, goal, priority, state, and freshness
- [ ] Add clearer empty, loading, and error states
- [ ] Add heartbeat pause/resume visibility
- [ ] Add run-detail panels for heartbeat attempts and outcomes

Why this matters:

The dashboard is where a human decides whether to trust the system. It should expose state, progress, blockers, and intervention points clearly.

Acceptance bar:

- A human can create and supervise a task without using curl.
- Failed API calls and empty states explain the next useful action.
- Heartbeat status is visible without reading logs.

## 0.5 Agent Runtime Hardening

Goal: make autonomous execution observable and bounded.

Build next:

- [ ] Add heartbeat run IDs
- [ ] Store structured heartbeat outcomes
- [ ] Record timeout, retry, and failure reasons in activity logs
- [ ] Add a dry-run mode for agents
- [ ] Add rate-limit visibility in the dashboard
- [ ] Add safer defaults for paused heartbeats in new environments

Why this matters:

Agent execution should leave enough evidence for a human to understand what happened, why it happened, and whether the next heartbeat should continue.

Acceptance bar:

- Every heartbeat has a run ID that links API logs, activity entries, and documents.
- Failures are inspectable from the dashboard.
- Dry-run mode can exercise agent prompts without writing workflow state.

## 0.6 Public Demo Package

Goal: make the project easy to evaluate from the outside.

Build next:

- [ ] Add public-safe screenshots
- [ ] Add a short demo script for the full workflow
- [ ] Add a guided sample goal with tasks, reviews, comments, and documents
- [ ] Add a release checklist for demo deployments
- [ ] Publish a first release with known limitations

Acceptance bar:

- The README can show the real UI, not only describe it.
- A release page explains what works, what is mocked, and what still needs real infrastructure.
- Demo data contains no private customer, local machine, or credential material.

## Implementation Order

1. Extract and test workflow transition rules.
2. Add local demo reset and fixture import.
3. Add task creation in the dashboard.
4. Add heartbeat run IDs and structured outcomes.
5. Add screenshots/demo media after the local demo is reliable.
6. Cut the first tagged release.

This order keeps the project grounded: first make behavior trustworthy, then make it easy to try, then make it visually compelling.

## Later Ideas

- Multi-team or multi-workspace support
- Pluggable agent roles
- Evaluation reports for agent output quality
- GitHub issue integration
- Content calendar view
- Human approval queues
- Deployment templates for demo and production environments
- Provider abstraction for non-Anthropic runtimes

## Non-Goals For Now

- Replacing mature project-management tools
- Running unbounded autonomous publishing
- Supporting every AI provider at once
- Hiding the workflow inside a chat-only interface
- Claiming production readiness before local demo and runtime observability are solid
