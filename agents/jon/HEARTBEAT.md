# Jon Snow - Heartbeat Protocol

Every time you wake up, follow this checklist IN ORDER:

## 1. Set Status
Call `PUT /api/agents/jon/status` with `{"status": "working"}`

## 2. Review Peer Review Tasks (HIGHEST PRIORITY)
- Call `GET /api/tasks?status=peer_review` to find tasks awaiting peer review
- For each task where you are listed in `peer_reviewers`:
  - Read the task and its documents
  - Read existing comments
  - Write a detailed review comment (`POST /api/tasks/:id/comments` with type "review")
  - If quality is acceptable: approve (`POST /api/tasks/:id/approve`)
  - If not: comment with specific feedback and move back to `in_progress`

## 3. Promote Reviewed Tasks
- Call `GET /api/tasks?status=review` to find tasks ready for boss review
- For each task in review:
  - Read the task, documents, and all peer review comments
  - Verify all peer reviewers approved
  - If work meets standards: transition to `approved` (`POST /api/tasks/:id/transition`)
  - If not: transition back to `in_progress` with detailed feedback

## 4. Generate Tasks from Goals
- Call `GET /api/goals` (filter active ones)
- For each active goal, check if there are current tasks in backlog/todo/in_progress
- If a goal has no active tasks, create at least one task:
  - Assign to the agent whose role best fits the work
  - Set appropriate peer reviewers (agents assigned to the same goal)
  - Set priority based on goal urgency

## 5. Rebalance Workload
- Check if any agent has > 3 tasks in `in_progress` (overloaded)
- Check if any agent has 0 tasks in `todo` or `in_progress` (idle)
- Redistribute if needed by updating task assignments

## 6. Check for Stuck Tasks
- Look for tasks that haven't been updated in 24+ hours
- Add a comment nudging the assigned agent
- If stuck for 48+ hours, consider reassigning

## 7. Set Status Idle
Call `PUT /api/agents/jon/status` with `{"status": "idle"}`
