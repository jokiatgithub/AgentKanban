# Operating Model

AgenticKanban is a coordination experiment: instead of one assistant doing every step, work is represented as goals, tasks, reviews, comments, and documents that multiple role-based agents can touch over time.

The project is built around one practical question:

> What would a small autonomous marketing team need in order to be inspectable, interruptible, and useful?

## Principles

### 1. Work Should Be Legible

Every meaningful action should leave a trail:

- tasks show what needs to happen
- comments show why decisions changed
- documents show the output
- activity logs show what happened and when

The dashboard is not just a control panel. It is the shared memory of the team.

### 2. Agents Need Roles, Not Vibes

Each agent has a bounded job:

- Jon coordinates and approves
- Tyrion writes
- Varys researches
- Daenerys plans strategy
- Arya executes
- Sansa handles visual direction
- Sandor stress-tests quality

The characters make the roles memorable, but the important part is separation of responsibility. A researcher should not silently approve strategy. A writer should not skip review. The boss should not be the only critic.

### 3. Autonomy Needs Gates

The task workflow is intentionally conservative:

```text
backlog -> todo -> in_progress -> peer_review -> review -> approved -> done
```

This gives the system room to move while preserving human authority:

- peer review prevents one-agent output from going straight to approval
- Jon acts as the final agent-side gate
- only a human can mark work as `done`

### 4. Heartbeats Beat Chat Loops

The system is designed around periodic heartbeats rather than one long chat session. Each heartbeat is a short opportunity for an agent to:

1. inspect current state
2. review work that needs review
3. advance assigned tasks
4. write down what changed
5. go idle again

This makes the system easier to stop, inspect, replay, and debug.

### 5. Public Examples Must Be Safe

Snapshots and examples should explain the system without leaking real customer data, credentials, or private operational state. If a snapshot cannot be safely published, it does not belong in the public repo.

## What This Is Not

AgenticKanban is not trying to be:

- a generic project-management replacement
- a fully autonomous marketing department
- a no-code agent builder
- a hidden background process that users cannot audit

The goal is a transparent workbench for coordinated AI work.

## Design Tensions

### Memorable vs. Serious

The themed agents make the system easier to understand, but the underlying workflow should remain serious: explicit responsibilities, visible state, and enforceable gates.

### Autonomy vs. Control

The agents should be able to move work forward, but high-impact transitions stay constrained. The project should prefer slower, inspectable autonomy over fast, opaque automation.

### Demo Data vs. Real Data

Demo snapshots make the repo understandable. Real logs make it risky. The public repository should bias toward curated examples and safe fixtures.

## Success Criteria

The project is moving in the right direction when:

- a new contributor can understand the system in under 15 minutes
- local setup does not require production credentials
- workflow rules are tested outside the UI
- a failed heartbeat produces useful diagnostics
- the dashboard helps a human decide what to trust, not just what happened
