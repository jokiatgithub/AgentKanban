# Architecture

AgenticKanban has four main surfaces:

1. **Cloudflare Worker**: API gateway, task workflow engine, scheduler entrypoint
2. **Cloudflare D1**: persistent state for agents, goals, tasks, comments, documents, and activity
3. **Cloudflare Container**: long-running runtime that executes agent heartbeats through Claude Code
4. **React dashboard**: human-facing supervision interface

## System Flow

```mermaid
flowchart TD
  Human["Human operator"] --> Dashboard["React dashboard"]
  Dashboard --> Worker["Cloudflare Worker API"]
  Worker --> D1["Cloudflare D1"]
  Cron["Cloudflare cron"] --> Worker
  Worker --> Container["Cloudflare Container"]
  Container --> Claude["Claude Code CLI"]
  Claude --> Worker
  Worker --> D1
```

## Worker

Primary files:

- `src/index.ts`
- `src/types.ts`
- `src/orchestrator/scheduler.ts`

The Worker owns:

- request routing
- bearer-token auth for `/api/*`
- workflow transitions
- peer-review approvals
- dashboard summary data
- cron-triggered heartbeats
- manual heartbeat testing
- container health and diagnostics passthrough

The Worker is the enforcement point for task-state rules. The dashboard may suggest actions, and agents may request actions, but the Worker decides whether transitions are legal.

## Database

Primary file:

- `schema.sql`

Tables:

- `agents`
- `goals`
- `tasks`
- `comments`
- `documents`
- `activity_log`

The schema keeps workflow state simple and inspectable. JSON strings are used for arrays such as `assigned_agents`, `peer_reviewers`, and `peer_approvals`; that keeps the first version compact, though a future version may normalize those relationships if querying becomes more complex.

## Container Runtime

Primary files:

- `src/container.ts`
- `container/heartbeat-server.js`
- `container/Dockerfile`

The Worker sends one heartbeat payload to the shared container:

- agent id
- role/personality files
- heartbeat checklist
- teammate reference
- Worker URL
- API secret
- Anthropic API key

The container writes those files into a temporary agent workspace and runs Claude Code in headless mode. The agent then uses the Worker API to inspect and update kanban state.

The current runtime uses a single container instance. That keeps coordination simple but means long-running heartbeats can delay later agents.

## Dashboard

Primary files:

- `ui/src/App.tsx`
- `ui/src/api/client.ts`
- `ui/src/components/*`

The dashboard shows:

- agent status
- active goals
- activity feed
- kanban columns
- task details
- task comments
- attached documents

The dashboard is intentionally supervisory. It should help a human understand and intervene in the system, not hide the system behind a polished assistant chat.

## Scheduling

The Cloudflare cron fires every two minutes. The scheduler maps minute slots onto agents in a repeating 14-minute cycle:

```text
00 Jon
02 Tyrion
04 Varys
06 Daenerys
08 Arya
10 Sansa
12 Sandor
```

The cycle repeats through the hour.

## Workflow Rules

Task states:

```text
backlog -> todo -> in_progress -> peer_review -> review -> approved -> done
```

Important gates:

- `peer_review -> review` requires all assigned peer reviewers to approve
- `review -> approved` requires Jon
- `approved -> done` requires a human

These rules live in the Worker so agents and UI clients cannot bypass them.

## Current Limits

- There are no automated unit tests yet for workflow transitions.
- The dashboard can update tasks but does not yet provide a full task creation form.
- Snapshots are curated examples, not a complete fixture system.
- Agent execution depends on Claude Code availability inside the container.
- Secret rotation and environment setup are manual.

## Good Architecture Next Steps

- Extract workflow transition logic into a small testable module.
- Add fixtures for safe demo data.
- Add a local mock heartbeat runner for development without Cloudflare Containers.
- Separate public demo docs from private deployment runbooks.
- Add structured validation for API request bodies.
