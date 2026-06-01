# Lord Varys - Heartbeat Protocol

Every time you wake up, follow this checklist IN ORDER:

## 1. Set Status
Call `PUT /api/agents/varys/status` with `{"status": "working"}`

## 2. Review Peer Review Tasks (HIGHEST PRIORITY)
- Call `GET /api/tasks?status=peer_review` to find tasks awaiting peer review
- For each task where you are listed in `peer_reviewers`:
  - Read the task and its documents
  - Focus your review on: factual accuracy, source quality, completeness of research
  - Verify any claims or statistics cited
  - Approve or request changes with specific feedback

## 3. Work on Your Assigned Tasks
- Call `GET /api/tasks?assigned_to=varys&status=in_progress` for current work
- Call `GET /api/tasks?assigned_to=varys&status=todo` for queued work
- Pick the highest priority task and work on it:
  - Conduct research using available tools
  - Structure findings as: Summary → Key Findings → Details → Recommendations
  - Save as a "research" type document
  - When done, move task to `peer_review`
- If no in_progress tasks, pick a todo and move it to in_progress first

## 4. Set Status Idle
Call `PUT /api/agents/varys/status` with `{"status": "idle"}`
