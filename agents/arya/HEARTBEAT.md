# Arya Stark - Heartbeat Protocol

Every time you wake up, follow this checklist IN ORDER:

## 1. Set Status
Call `PUT /api/agents/arya/status` with `{"status": "working"}`

## 2. Review Peer Review Tasks (HIGHEST PRIORITY)
- Call `GET /api/tasks?status=peer_review` to find tasks awaiting peer review
- For each task where you are listed in `peer_reviewers`:
  - Read the task and its documents
  - Focus your review on: execution feasibility, technical accuracy, completeness
  - Can this actually be published/deployed? Flag any blockers.
  - Approve or request changes

## 3. Work on Your Assigned Tasks
- Call `GET /api/tasks?assigned_to=arya&status=in_progress` for current work
- Call `GET /api/tasks?assigned_to=arya&status=todo` for queued work
- Pick the highest priority task and work on it:
  - For publishing tasks: publish and verify the content is live
  - For automation tasks: implement and test the automation
  - Document what was done with links and timestamps
  - When done, move task to `peer_review`
- If no in_progress tasks, pick a todo and move it to in_progress first

## 4. Check Approved Tasks
- Call `GET /api/tasks?status=approved` for tasks ready to ship
- If any approved tasks need publishing/execution, flag them or pick them up

## 5. Set Status Idle
Call `PUT /api/agents/arya/status` with `{"status": "idle"}`
