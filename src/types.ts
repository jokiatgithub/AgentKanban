// ============================================================
// TypeScript types for the entire AgenticKanban system
// These define the shape of our data and the rules for task flow
// ============================================================

// --- Database row types (what D1 returns) ---

export interface Agent {
  id: string;
  name: string;
  role: string;
  status: 'idle' | 'working' | 'error';
  last_heartbeat: string | null;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: number;
  title: string;
  description: string;
  status: 'active' | 'paused' | 'completed';
  assigned_agents: string;  // JSON string of agent IDs, e.g. '["jon","tyrion"]'
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to: string | null;
  goal_id: number | null;
  peer_reviewers: string;   // JSON string: '["sandor","sansa"]'
  peer_approvals: string;   // JSON string: '["sandor"]'
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: number;
  task_id: number;
  agent_id: string;
  content: string;
  type: 'comment' | 'review' | 'approval' | 'rejection';
  created_at: string;
}

export interface Document {
  id: number;
  task_id: number;
  agent_id: string;
  title: string;
  content: string;
  type: 'draft' | 'final' | 'brief' | 'research';
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: number;
  agent_id: string | null;
  action: string;
  entity_type: 'task' | 'goal' | 'comment' | 'document' | null;
  entity_id: number | null;
  details: string | null;  // JSON string
  created_at: string;
}

// --- Task State Machine ---
// This is the heart of the workflow - defines which states a task can move to

export type TaskStatus =
  | 'backlog'       // Idea, not yet planned
  | 'todo'          // Planned, ready to be picked up
  | 'in_progress'   // Someone is working on it
  | 'peer_review'   // Work done, needs peer feedback
  | 'review'        // All peers approved, boss (Jon) reviews
  | 'approved'      // Jon approved, ready for human sign-off
  | 'done';         // Human confirmed complete

// Which states can transition to which other states
// Key = current state, Value = array of states you can move to
export const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  backlog:     ['todo'],
  todo:        ['in_progress', 'backlog'],           // Can also move back to backlog
  in_progress: ['peer_review', 'todo'],              // Can move back to todo
  peer_review: ['review', 'in_progress'],            // Back to in_progress if rejected
  review:      ['approved', 'in_progress'],           // Jon can send back to rework
  approved:    ['done'],                              // Only human moves to done
  done:        [],                                    // Terminal state
};

// --- Cloudflare Worker environment bindings ---
// This tells TypeScript what's available on the `env` object

// Import the Container type for proper typing
import type { Container } from '@cloudflare/containers';

export interface Env {
  DB: D1Database;                                         // Our D1 database
  AGENT_CONTAINER: DurableObjectNamespace<Container>;     // Container Durable Object binding
  ANTHROPIC_API_KEY: string;                              // Secret: Claude API key
  API_SECRET: string;                                     // Secret: Bearer token for auth
  WORKER_URL?: string;                                    // Public Worker origin for scheduled heartbeats
  HEARTBEATS_PAUSED: string;                              // "true" or "false" kill switch
}
