-- AgenticKanban Database Schema
-- 6 tables that track everything our AI marketing team does

-- ============================================================
-- TABLE 1: agents
-- Each row = one AI agent (Jon, Tyrion, Varys, etc.)
-- ============================================================
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY,              -- e.g. "jon", "tyrion"
  name TEXT NOT NULL,               -- e.g. "Jon Snow"
  role TEXT NOT NULL,               -- e.g. "Boss", "Content Writer"
  status TEXT NOT NULL DEFAULT 'idle',  -- "idle" | "working" | "error"
  last_heartbeat TEXT,              -- ISO timestamp of last heartbeat
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- TABLE 2: goals
-- Long-term objectives that agents work toward
-- Jon (boss) creates daily tasks from these goals
-- ============================================================
CREATE TABLE IF NOT EXISTS goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,               -- e.g. "Launch Twitter presence"
  description TEXT NOT NULL,         -- Detailed goal description
  status TEXT NOT NULL DEFAULT 'active',  -- "active" | "paused" | "completed"
  assigned_agents TEXT NOT NULL DEFAULT '[]',  -- JSON array of agent IDs
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- TABLE 3: tasks
-- The core of the kanban board - work items that flow through states
-- Workflow: backlog → todo → in_progress → peer_review → review → approved → done
-- ============================================================
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,               -- Short task title
  description TEXT NOT NULL,         -- What needs to be done
  status TEXT NOT NULL DEFAULT 'backlog',  -- Current workflow state
  priority TEXT NOT NULL DEFAULT 'medium', -- "low" | "medium" | "high" | "urgent"
  assigned_to TEXT,                  -- Agent ID who owns this task
  goal_id INTEGER,                   -- Which goal this task supports
  peer_reviewers TEXT NOT NULL DEFAULT '[]',   -- JSON array: agent IDs assigned to review
  peer_approvals TEXT NOT NULL DEFAULT '[]',   -- JSON array: agent IDs who approved
  created_by TEXT NOT NULL,          -- Agent ID who created the task
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (assigned_to) REFERENCES agents(id),
  FOREIGN KEY (goal_id) REFERENCES goals(id),
  FOREIGN KEY (created_by) REFERENCES agents(id)
);

-- ============================================================
-- TABLE 4: comments
-- Agents leave comments on tasks (feedback, peer reviews, etc.)
-- ============================================================
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL,          -- Which task this comment is on
  agent_id TEXT NOT NULL,            -- Who wrote the comment
  content TEXT NOT NULL,             -- The comment text
  type TEXT NOT NULL DEFAULT 'comment', -- "comment" | "review" | "approval" | "rejection"
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (task_id) REFERENCES tasks(id),
  FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- ============================================================
-- TABLE 5: documents
-- Work output from agents (blog posts, research reports, etc.)
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER NOT NULL,          -- Which task produced this document
  agent_id TEXT NOT NULL,            -- Who created it
  title TEXT NOT NULL,               -- Document title
  content TEXT NOT NULL,             -- The actual content (markdown)
  type TEXT NOT NULL DEFAULT 'draft', -- "draft" | "final" | "brief" | "research"
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (task_id) REFERENCES tasks(id),
  FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- ============================================================
-- TABLE 6: activity_log
-- Audit trail of everything that happens in the system
-- ============================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id TEXT,                     -- Who did it (null for system events)
  action TEXT NOT NULL,              -- e.g. "task_created", "status_changed", "heartbeat"
  entity_type TEXT,                  -- "task" | "goal" | "comment" | "document"
  entity_id INTEGER,                 -- ID of the affected entity
  details TEXT,                      -- JSON blob with extra context
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_goal ON tasks(goal_id);
CREATE INDEX IF NOT EXISTS idx_comments_task ON comments(task_id);
CREATE INDEX IF NOT EXISTS idx_documents_task ON documents(task_id);
CREATE INDEX IF NOT EXISTS idx_activity_agent ON activity_log(agent_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_log(created_at);
