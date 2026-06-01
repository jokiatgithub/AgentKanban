export type AgentStatus = 'idle' | 'working' | 'error';
export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'peer_review' | 'review' | 'approved' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type GoalStatus = 'active' | 'paused' | 'completed';
export type CommentType = 'comment' | 'review' | 'approval' | 'rejection';
export type DocumentType = 'draft' | 'final' | 'brief' | 'research' | 'strategy';

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  last_heartbeat: string | null;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: number;
  title: string;
  description: string;
  status: GoalStatus;
  assigned_agents: string; // JSON string of agent IDs
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assigned_to: string | null;
  goal_id: number | null;
  peer_reviewers: string; // JSON string
  peer_approvals: string; // JSON string
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type TaskUpdate = Partial<{
  title: string;
  description: string;
  assigned_to: string | null;
  priority: Priority;
  peer_reviewers: string[];
}>;

export interface Comment {
  id: number;
  task_id: number;
  agent_id: string;
  content: string;
  type: CommentType;
  created_at: string;
}

export interface Document {
  id: number;
  task_id: number;
  agent_id: string;
  title: string;
  content: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: number;
  agent_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  details: string | null; // JSON string
  created_at: string;
}

export interface DashboardData {
  agents: Agent[];
  task_counts: { status: string; count: number }[];
  active_goals: number;
  recent_activity: ActivityLog[];
}

export const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  backlog: ['todo'],
  todo: ['in_progress', 'backlog'],
  in_progress: ['peer_review', 'todo'],
  peer_review: ['review', 'in_progress'],
  review: ['approved', 'in_progress'],
  approved: ['done'],
  done: [],
};

// Column display order for the kanban board
export const TASK_STATUSES: TaskStatus[] = [
  'backlog', 'todo', 'in_progress', 'peer_review', 'review', 'approved', 'done'
];
