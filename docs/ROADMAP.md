# Roadmap

This roadmap is intentionally practical. The project should become easier to run, inspect, and trust before it becomes more autonomous.

## 0.1 Public-Ready Foundation

Status: in progress

- [x] Add README and setup guidance
- [x] Add CI for Worker typecheck and dashboard build
- [x] Remove committed secrets and publish from a clean history
- [x] Add contribution, security, and operating-model docs
- [ ] Add screenshots or a short dashboard demo clip
- [ ] Add a public-safe demo dataset

## 0.2 Trustworthy Workflow Core

Goal: make workflow behavior testable outside the UI.

- [ ] Extract task transition rules into a dedicated module
- [ ] Add tests for all valid and invalid transitions
- [ ] Add tests for peer-review approval gates
- [ ] Add tests for human-only `done` transitions
- [ ] Add typed request validation for task, goal, comment, and document writes

## 0.3 Local Development Loop

Goal: make the project useful without deploying Cloudflare infrastructure first.

- [ ] Document local D1 setup end-to-end
- [ ] Add a local seed/demo reset command
- [ ] Add a mock heartbeat runner for one agent
- [ ] Add local troubleshooting docs for Wrangler, D1, and dashboard auth
- [ ] Make snapshots importable as local demo data

## 0.4 Dashboard Supervision

Goal: make the dashboard feel like a real operator console.

- [ ] Add task creation from the kanban board
- [ ] Add clearer empty/error/loading states
- [ ] Add filter chips for agent, goal, priority, and freshness
- [ ] Add document creation/editing from task detail
- [ ] Add a heartbeat pause/resume indicator

## 0.5 Agent Runtime Hardening

Goal: make autonomous execution safer and more observable.

- [ ] Add heartbeat run IDs
- [ ] Store structured heartbeat outcomes
- [ ] Add timeout and retry reporting to activity logs
- [ ] Add rate-limit visibility in the dashboard
- [ ] Add a dry-run mode for agents

## Later Ideas

- Multi-team or multi-workspace support
- Pluggable agent roles
- Evaluation reports for agent output quality
- GitHub issue integration
- Content calendar view
- Human approval queues
- Deployment templates for demo and production environments

## Non-Goals For Now

- Replacing mature project-management tools
- Running unbounded autonomous publishing
- Supporting every AI provider
- Hiding the workflow inside a chat-only interface
