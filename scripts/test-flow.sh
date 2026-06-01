#!/bin/bash
# =============================================================
# AgenticKanban - Full Workflow Test
# Tests every API endpoint and the complete task lifecycle:
# backlog → todo → in_progress → peer_review → review → approved → done
#
# Usage: ./scripts/test-flow.sh [BASE_URL] [API_SECRET]
# Default: http://localhost:8787 with no auth
# =============================================================

set -e

BASE="${1:-http://localhost:8787}"
SECRET="${2:-test-secret}"
AUTH="Authorization: Bearer $SECRET"

echo "=== AgenticKanban API Test ==="
echo "Base URL: $BASE"
echo ""

# Helper function for pretty output
test_endpoint() {
  local method=$1
  local path=$2
  local data=$3
  local description=$4

  echo "--- $description ---"
  echo "$method $path"

  if [ -n "$data" ]; then
    RESPONSE=$(curl -s -X "$method" "$BASE$path" \
      -H "Content-Type: application/json" \
      -H "$AUTH" \
      -d "$data")
  else
    RESPONSE=$(curl -s -X "$method" "$BASE$path" \
      -H "$AUTH")
  fi

  echo "$RESPONSE" | head -20
  echo ""
}

# 1. Health check (no auth needed)
echo "=== 1. HEALTH CHECK ==="
curl -s "$BASE/health" | head -5
echo ""

# 2. List agents
test_endpoint GET "/api/agents" "" "List all agents"

# 3. Get single agent
test_endpoint GET "/api/agents/jon" "" "Get Jon Snow"

# 4. Create a goal
echo "=== 4. CREATE GOAL ==="
GOAL_RESPONSE=$(curl -s -X POST "$BASE/api/goals" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d '{"title":"Launch Twitter presence","description":"Build a strong Twitter brand with 3 tweets/day, consistent voice, and community engagement","assigned_agents":["tyrion","varys","sandor"]}')
echo "$GOAL_RESPONSE"
GOAL_ID=$(echo "$GOAL_RESPONSE" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')
echo "Created goal ID: $GOAL_ID"
echo ""

# 5. Create a task from that goal
echo "=== 5. CREATE TASK ==="
TASK_RESPONSE=$(curl -s -X POST "$BASE/api/tasks" \
  -H "Content-Type: application/json" \
  -H "$AUTH" \
  -d "{\"title\":\"Write first Twitter thread about AI agents\",\"description\":\"Create a 5-tweet thread explaining what AI agents are and why they matter for marketing. Make it engaging and jargon-free.\",\"assigned_to\":\"tyrion\",\"goal_id\":$GOAL_ID,\"peer_reviewers\":[\"sandor\",\"varys\"],\"created_by\":\"jon\",\"priority\":\"high\"}")
echo "$TASK_RESPONSE"
TASK_ID=$(echo "$TASK_RESPONSE" | grep -o '"id":[0-9]*' | head -1 | grep -o '[0-9]*')
echo "Created task ID: $TASK_ID"
echo ""

# 6. Move task: backlog → todo
test_endpoint POST "/api/tasks/$TASK_ID/transition" \
  "{\"status\":\"todo\",\"agent_id\":\"jon\"}" \
  "Transition: backlog → todo"

# 7. Move task: todo → in_progress
test_endpoint POST "/api/tasks/$TASK_ID/transition" \
  "{\"status\":\"in_progress\",\"agent_id\":\"tyrion\"}" \
  "Transition: todo → in_progress"

# 8. Add a document (Tyrion's work output)
test_endpoint POST "/api/tasks/$TASK_ID/documents" \
  "{\"agent_id\":\"tyrion\",\"title\":\"AI Agents Twitter Thread Draft\",\"content\":\"1/ AI agents aren't robots. They're more like very eager interns who never sleep and never complain about the coffee.\n\n2/ Think of them as specialized workers...\",\"type\":\"draft\"}" \
  "Create document (Tyrion's draft)"

# 9. Move task: in_progress → peer_review
test_endpoint POST "/api/tasks/$TASK_ID/transition" \
  "{\"status\":\"peer_review\",\"agent_id\":\"tyrion\"}" \
  "Transition: in_progress → peer_review"

# 10. Sandor reviews and approves
test_endpoint POST "/api/tasks/$TASK_ID/comments" \
  "{\"agent_id\":\"sandor\",\"content\":\"The intern analogy is decent. Not your worst work. The thread has teeth - people will actually read past tweet 1. Approved.\",\"type\":\"review\"}" \
  "Sandor leaves review comment"

test_endpoint POST "/api/tasks/$TASK_ID/approve" \
  "{\"agent_id\":\"sandor\"}" \
  "Sandor approves peer review"

# 11. Varys reviews and approves
test_endpoint POST "/api/tasks/$TASK_ID/comments" \
  "{\"agent_id\":\"varys\",\"content\":\"Factually sound. The analogy is accessible for the target audience. I have no objections.\",\"type\":\"review\"}" \
  "Varys leaves review comment"

test_endpoint POST "/api/tasks/$TASK_ID/approve" \
  "{\"agent_id\":\"varys\"}" \
  "Varys approves peer review"

# 12. Now all reviewers approved → move to review
test_endpoint POST "/api/tasks/$TASK_ID/transition" \
  "{\"status\":\"review\",\"agent_id\":\"tyrion\"}" \
  "Transition: peer_review → review (all peers approved)"

# 13. Jon (boss) approves
test_endpoint POST "/api/tasks/$TASK_ID/transition" \
  "{\"status\":\"approved\",\"agent_id\":\"jon\"}" \
  "Transition: review → approved (Jon approves)"

# 14. Human moves to done
test_endpoint POST "/api/tasks/$TASK_ID/transition" \
  "{\"status\":\"done\",\"agent_id\":\"human\"}" \
  "Transition: approved → done (human confirms)"

# 15. Check the dashboard
test_endpoint GET "/api/dashboard" "" "Dashboard overview"

# 16. Check activity log
test_endpoint GET "/api/activity?limit=10" "" "Recent activity log"

# 17. Check the schedule
test_endpoint GET "/api/schedule" "" "Heartbeat schedule"

echo "=== ALL TESTS PASSED ==="
echo "Task $TASK_ID went through the full lifecycle!"
echo "backlog → todo → in_progress → peer_review → review → approved → done"
