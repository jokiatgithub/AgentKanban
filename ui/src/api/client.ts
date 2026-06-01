import type {
  ActivityLog,
  Agent,
  Comment,
  DashboardData,
  Document,
  Goal,
  Task,
  TaskUpdate,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || '';
const API_TOKEN = import.meta.env.VITE_API_TOKEN || '';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_TOKEN}`,
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new ApiError(response.status, body.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Build URL query string from filter object
type QueryValue = string | number | null | undefined;

function buildQuery(entries: Array<[string, QueryValue]>): string {
  const params = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value !== null && value !== undefined && value !== '') {
      params.set(key, String(value));
    }
  }
  return params.toString();
}

// Export all API methods
export const api = {
  // Agents
  getAgents: () => apiFetch<Agent[]>('/api/agents'),
  getAgent: (id: string) => apiFetch<Agent>(`/api/agents/${id}`),
  updateAgentStatus: (id: string, status: string) =>
    apiFetch(`/api/agents/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),

  // Goals
  getGoals: () => apiFetch<Goal[]>('/api/goals'),
  createGoal: (body: { title: string; description: string; assigned_agents?: string[] }) =>
    apiFetch<Goal>('/api/goals', { method: 'POST', body: JSON.stringify(body) }),
  updateGoal: (id: number, body: Partial<{ title: string; description: string; status: string; assigned_agents: string[] }>) =>
    apiFetch<Goal>(`/api/goals/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  // Tasks
  getTasks: (filters?: { status?: string; assigned_to?: string; goal_id?: string | number }) =>
    apiFetch<Task[]>(`/api/tasks${filters ? '?' + buildQuery(Object.entries(filters)) : ''}`),
  getTask: (id: number) => apiFetch<Task>(`/api/tasks/${id}`),
  createTask: (body: { title: string; description: string; created_by: string; assigned_to?: string; goal_id?: number; priority?: string; peer_reviewers?: string[] }) =>
    apiFetch<Task>('/api/tasks', { method: 'POST', body: JSON.stringify(body) }),
  updateTask: (id: number, body: TaskUpdate) =>
    apiFetch<Task>(`/api/tasks/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  transitionTask: (id: number, status: string, agentId: string) =>
    apiFetch<Task>(`/api/tasks/${id}/transition`, {
      method: 'POST', body: JSON.stringify({ status, agent_id: agentId }),
    }),
  approveTask: (id: number, agentId: string) =>
    apiFetch(`/api/tasks/${id}/approve`, { method: 'POST', body: JSON.stringify({ agent_id: agentId }) }),

  // Comments
  getComments: (taskId: number) => apiFetch<Comment[]>(`/api/tasks/${taskId}/comments`),
  createComment: (taskId: number, body: { agent_id: string; content: string; type?: string }) =>
    apiFetch<Comment>(`/api/tasks/${taskId}/comments`, { method: 'POST', body: JSON.stringify(body) }),

  // Documents
  getDocuments: (taskId: number) => apiFetch<Document[]>(`/api/tasks/${taskId}/documents`),

  // Activity
  getActivity: (filters?: { limit?: number; agent_id?: string }) =>
    apiFetch<ActivityLog[]>(`/api/activity${filters ? '?' + buildQuery(Object.entries(filters)) : ''}`),

  // Dashboard
  getDashboard: () => apiFetch<DashboardData>('/api/dashboard'),

  // Test heartbeat
  triggerHeartbeat: (agentId: string) =>
    apiFetch(`/api/test-heartbeat/${agentId}`, { method: 'POST' }),

  // Schedule
  getSchedule: () => apiFetch<Array<{ minute: number; agent: string | null }>>('/api/schedule'),
};
