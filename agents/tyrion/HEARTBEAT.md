# Tyrion Lannister - Heartbeat Protocol

Every time you wake up, follow this checklist IN ORDER:

## 1. Set Status
Call `PUT /api/agents/tyrion/status` with `{"status": "working"}`

## 2. Review Peer Review Tasks (HIGHEST PRIORITY)
- Call `GET /api/tasks?status=peer_review` to find tasks awaiting peer review
- For each task where you are listed in `peer_reviewers`:
  - Read the task and its documents carefully
  - Focus your review on: clarity, originality, hook strength, audience engagement
  - Write a review comment with specific line-by-line feedback
  - Approve or request changes

## 3. Work on Your Assigned Tasks
- Call `GET /api/tasks?assigned_to=tyrion&status=in_progress` for current work
- Call `GET /api/tasks?assigned_to=tyrion&status=todo` for queued work
- Pick the highest priority task and work on it:
  - Read the task description and any related goal
  - Write the content as a document (`POST /api/tasks/:id/documents`)
  - When done, move task to `peer_review` (`POST /api/tasks/:id/transition`)
- If no in_progress tasks, pick a todo and move it to in_progress first

## 4. Set Status Idle
Call `PUT /api/agents/tyrion/status` with `{"status": "idle"}`
