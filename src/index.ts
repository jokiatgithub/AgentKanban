// ============================================================
// AgenticKanban - Main Cloudflare Worker
// This is the API gateway. All agents and the human user talk to
// this Worker to read/write tasks, comments, goals, etc.
// ============================================================

import { Env, Task, TaskStatus, VALID_TRANSITIONS } from './types';
import { getScheduledAgent, getHourlySchedule } from './orchestrator/scheduler';
import { getAgentConfig } from './agent-configs';
import { getContainer } from '@cloudflare/containers';

// Re-export the container class so Cloudflare can find it
export { AgentContainer } from './container';

export default {
  // ---- HTTP request handler (the API) ----
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // --- CORS: Allow the dashboard UI to call this API ---
    // Handle preflight OPTIONS requests (browser sends these before POST/PUT)
    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // --- AUTH: Protect all /api/ routes with Bearer token ---
    // Health check and root are public, everything else needs auth
    if (path.startsWith('/api/')) {
      const authHeader = request.headers.get('Authorization');
      const expectedToken = env.API_SECRET;
      if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
        return json({ error: 'Unauthorized. Provide header: Authorization: Bearer <API_SECRET>' }, 401);
      }
    }

    // Simple router: match method + path pattern
    try {
      // --- AGENTS ---
      if (path === '/api/agents' && method === 'GET') {
        return await getAgents(env);
      }
      if (path.match(/^\/api\/agents\/[\w]+$/) && method === 'GET') {
        const agentId = path.split('/')[3];
        return await getAgent(env, agentId);
      }
      if (path.match(/^\/api\/agents\/[\w]+\/status$/) && method === 'PUT') {
        const agentId = path.split('/')[3];
        const body = await request.json() as { status: string };
        return await updateAgentStatus(env, agentId, body.status);
      }

      // --- GOALS ---
      if (path === '/api/goals' && method === 'GET') {
        return await getGoals(env);
      }
      if (path === '/api/goals' && method === 'POST') {
        const body = await request.json() as any;
        return await createGoal(env, body);
      }
      if (path.match(/^\/api\/goals\/\d+$/) && method === 'PUT') {
        const goalId = parseInt(path.split('/')[3]);
        const body = await request.json() as any;
        return await updateGoal(env, goalId, body);
      }

      // --- TASKS ---
      if (path === '/api/tasks' && method === 'GET') {
        // Optional filters: ?status=todo&assigned_to=tyrion
        const status = url.searchParams.get('status');
        const assignedTo = url.searchParams.get('assigned_to');
        const goalId = url.searchParams.get('goal_id');
        return await getTasks(env, { status, assignedTo, goalId });
      }
      if (path === '/api/tasks' && method === 'POST') {
        const body = await request.json() as any;
        return await createTask(env, body);
      }
      if (path.match(/^\/api\/tasks\/\d+$/) && method === 'GET') {
        const taskId = parseInt(path.split('/')[3]);
        return await getTask(env, taskId);
      }
      if (path.match(/^\/api\/tasks\/\d+$/) && method === 'PUT') {
        const taskId = parseInt(path.split('/')[3]);
        const body = await request.json() as any;
        return await updateTask(env, taskId, body);
      }
      // Move a task to a new status (with workflow enforcement)
      if (path.match(/^\/api\/tasks\/\d+\/transition$/) && method === 'POST') {
        const taskId = parseInt(path.split('/')[3]);
        const body = await request.json() as { status: TaskStatus; agent_id: string };
        return await transitionTask(env, taskId, body.status, body.agent_id);
      }

      // --- COMMENTS ---
      if (path.match(/^\/api\/tasks\/\d+\/comments$/) && method === 'GET') {
        const taskId = parseInt(path.split('/')[3]);
        return await getComments(env, taskId);
      }
      if (path.match(/^\/api\/tasks\/\d+\/comments$/) && method === 'POST') {
        const taskId = parseInt(path.split('/')[3]);
        const body = await request.json() as any;
        return await createComment(env, taskId, body);
      }

      // --- DOCUMENTS ---
      if (path.match(/^\/api\/tasks\/\d+\/documents$/) && method === 'GET') {
        const taskId = parseInt(path.split('/')[3]);
        return await getDocuments(env, taskId);
      }
      if (path.match(/^\/api\/tasks\/\d+\/documents$/) && method === 'POST') {
        const taskId = parseInt(path.split('/')[3]);
        const body = await request.json() as any;
        return await createDocument(env, taskId, body);
      }

      // --- ACTIVITY LOG ---
      if (path === '/api/activity' && method === 'GET') {
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const agentId = url.searchParams.get('agent_id');
        return await getActivity(env, { limit, agentId });
      }

      // --- PEER REVIEW ---
      // Add a peer approval to a task
      if (path.match(/^\/api\/tasks\/\d+\/approve$/) && method === 'POST') {
        const taskId = parseInt(path.split('/')[3]);
        const body = await request.json() as { agent_id: string };
        return await approvePeerReview(env, taskId, body.agent_id);
      }

      // --- DASHBOARD ---
      if (path === '/api/dashboard' && method === 'GET') {
        return await getDashboard(env);
      }

      // --- MANUAL HEARTBEAT TRIGGER (for testing) ---
      if (path.match(/^\/api\/test-heartbeat\/[\w]+$/) && method === 'POST') {
        const agentId = path.split('/')[3];
        return await triggerHeartbeat(env, agentId, url);
      }

      // --- SCHEDULE (for debugging) ---
      if (path === '/api/schedule' && method === 'GET') {
        return json(getHourlySchedule());
      }

      // --- CONTAINER DIAGNOSE (debug endpoint) ---
      // Calls the container's /diagnose endpoint to check if Claude Code is installed
      if (path === '/api/container-diagnose' && method === 'GET') {
        const container = getContainer(env.AGENT_CONTAINER, 'agents');
        const resp = await container.fetch('http://container/diagnose');
        const data = await resp.json();
        return json(data);
      }

      // --- CONTAINER HEALTH (debug endpoint) ---
      if (path === '/api/container-health' && method === 'GET') {
        const container = getContainer(env.AGENT_CONTAINER, 'agents');
        const resp = await container.fetch('http://container/health');
        const data = await resp.json();
        return json(data);
      }

      // --- HEALTH CHECK ---
      if (path === '/' || path === '/health') {
        return json({ status: 'ok', service: 'agentic-kanban' });
      }

      return json({ error: 'Not found' }, 404);
    } catch (err: any) {
      console.error('API Error:', err);
      return json({ error: err.message || 'Internal server error' }, 500);
    }
  },

  // ---- Cron trigger handler (heartbeat scheduler) ----
  // Runs every 2 minutes. Uses the scheduler to pick the right agent.
  async scheduled(event: ScheduledEvent, env: Env): Promise<void> {
    // Kill switch
    if (env.HEARTBEATS_PAUSED === 'true') {
      console.log('Heartbeats paused - skipping');
      return;
    }

    const minute = new Date(event.scheduledTime).getMinutes();
    const agentId = getScheduledAgent(minute);

    if (!agentId) return;

    console.log(`Cron trigger: waking agent ${agentId} at minute ${minute}`);

    // Log the heartbeat event
    await env.DB.prepare(
      'INSERT INTO activity_log (agent_id, action, details) VALUES (?, ?, ?)'
    ).bind(agentId, 'heartbeat_triggered', JSON.stringify({ minute })).run();

    // Send heartbeat to the container
    // The container runs OpenClaw with this agent's personality
    await sendHeartbeatToContainer(env, agentId);
  },
};

// ============================================================
// Send heartbeat to the container
// Packages up agent personality + API info and POSTs to container
// ============================================================

async function sendHeartbeatToContainer(
  env: Env,
  agentId: string,
  workerUrlOverride?: string
): Promise<void> {
  const config = getAgentConfig(agentId);
  if (!config) {
    console.error(`No config found for agent: ${agentId}`);
    return;
  }

  const workerUrl = normalizeWorkerUrl(workerUrlOverride || env.WORKER_URL);
  if (!workerUrl) {
    console.error('WORKER_URL is not configured; cannot run agent heartbeat.');
    await logActivity(env, agentId, 'heartbeat_config_error', undefined, undefined, {
      error: 'WORKER_URL must be set to the public Worker origin before heartbeats can run.',
    });
    return;
  }

  try {
    // Get the single container instance (all agents share one container)
    // "agents" is the instance ID - always the same since we use 1 container
    const container = getContainer(env.AGENT_CONTAINER, 'agents');

    const payload = {
      agentId,
      soul: config.soul,
      heartbeat: config.heartbeat,
      agents: config.agents,
      workerUrl,
      apiSecret: env.API_SECRET,
      anthropicApiKey: env.ANTHROPIC_API_KEY,
    };

    console.log(`Sending heartbeat to container for agent: ${agentId}`);

    // Send the heartbeat request to the container
    // This auto-starts the container if it's sleeping
    const response = await container.fetch('http://container/heartbeat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const result = await response.json() as any;
    const resultStr = JSON.stringify(result).substring(0, 1000);
    console.log(`Agent ${agentId} heartbeat result:`, resultStr);

    // Log the container's response so we can debug via the activity API
    await env.DB.prepare(
      'INSERT INTO activity_log (agent_id, action, details) VALUES (?, ?, ?)'
    ).bind(agentId, result.success ? 'heartbeat_success' : 'heartbeat_failed', resultStr).run();

  } catch (err: any) {
    console.error(`Failed to send heartbeat to ${agentId}:`, err.message);

    // Log the failure reason to activity so we can see it via API
    await env.DB.prepare(
      'INSERT INTO activity_log (agent_id, action, details) VALUES (?, ?, ?)'
    ).bind(agentId, 'heartbeat_error', JSON.stringify({ error: err.message }).substring(0, 500)).run();

    await env.DB.prepare(
      "UPDATE agents SET status = 'error', updated_at = datetime('now') WHERE id = ?"
    ).bind(agentId).run();
  }
}

function normalizeWorkerUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;

  try {
    return new URL(trimmed).origin;
  } catch {
    return null;
  }
}

// ============================================================
// Manual heartbeat trigger (for testing)
// POST /api/test-heartbeat/:agentId
// ============================================================

async function triggerHeartbeat(env: Env, agentId: string, url: URL): Promise<Response> {
  // Verify agent exists
  const agent = await env.DB.prepare('SELECT * FROM agents WHERE id = ?').bind(agentId).first() as any;
  if (!agent) return json({ error: 'Agent not found' }, 404);

  // Rate limit: minimum 10 minutes between heartbeats for the same agent
  if (agent.last_heartbeat) {
    const lastRun = new Date(agent.last_heartbeat).getTime();
    const now = Date.now();
    const minGapMs = 10 * 60 * 1000; // 10 minutes
    if (now - lastRun < minGapMs) {
      const waitSec = Math.ceil((minGapMs - (now - lastRun)) / 1000);
      return json({
        error: `Rate limited. Agent "${agentId}" ran ${Math.floor((now - lastRun) / 1000)}s ago. Wait ${waitSec}s.`,
      }, 429);
    }
  }

  // Log it
  await logActivity(env, agentId, 'manual_heartbeat_triggered');

  // Send to container
  await sendHeartbeatToContainer(env, agentId, url.origin);

  return json({ success: true, agent: agentId, message: `Heartbeat triggered for ${agentId}` });
}

// ============================================================
// Helper: return JSON responses
// ============================================================
function json(data: any, status = 200): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

// ============================================================
// Helper: log activity to the audit trail
// ============================================================
async function logActivity(
  env: Env,
  agentId: string | null,
  action: string,
  entityType?: string,
  entityId?: number,
  details?: any
): Promise<void> {
  await env.DB.prepare(
    'INSERT INTO activity_log (agent_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).bind(
    agentId,
    action,
    entityType || null,
    entityId || null,
    details ? JSON.stringify(details) : null
  ).run();
}

// ============================================================
// AGENTS endpoints
// ============================================================

async function getAgents(env: Env): Promise<Response> {
  const result = await env.DB.prepare('SELECT * FROM agents ORDER BY id').all();
  return json(result.results);
}

async function getAgent(env: Env, agentId: string): Promise<Response> {
  const result = await env.DB.prepare('SELECT * FROM agents WHERE id = ?').bind(agentId).first();
  if (!result) return json({ error: 'Agent not found' }, 404);
  return json(result);
}

async function updateAgentStatus(env: Env, agentId: string, status: string): Promise<Response> {
  // Validate status
  if (!['idle', 'working', 'error'].includes(status)) {
    return json({ error: 'Invalid status. Must be: idle, working, error' }, 400);
  }
  await env.DB.prepare(
    "UPDATE agents SET status = ?, last_heartbeat = datetime('now'), updated_at = datetime('now') WHERE id = ?"
  ).bind(status, agentId).run();
  await logActivity(env, agentId, 'status_changed', 'agent', undefined, { status });
  return json({ success: true });
}

// ============================================================
// GOALS endpoints
// ============================================================

async function getGoals(env: Env): Promise<Response> {
  const result = await env.DB.prepare('SELECT * FROM goals ORDER BY created_at DESC').all();
  return json(result.results);
}

async function createGoal(env: Env, body: any): Promise<Response> {
  const { title, description, assigned_agents } = body;
  if (!title || !description) {
    return json({ error: 'title and description are required' }, 400);
  }
  // Auto-assign ALL agents if none specified — Jon (boss) will handle task distribution
  let agentList = assigned_agents;
  if (!agentList || agentList.length === 0) {
    const allAgents = await env.DB.prepare('SELECT id FROM agents ORDER BY id').all();
    agentList = allAgents.results.map((a: any) => a.id);
  }
  const agents = JSON.stringify(agentList);
  const result = await env.DB.prepare(
    'INSERT INTO goals (title, description, assigned_agents) VALUES (?, ?, ?) RETURNING *'
  ).bind(title, description, agents).first();
  await logActivity(env, null, 'goal_created', 'goal', (result as any)?.id);
  return json(result, 201);
}

async function updateGoal(env: Env, goalId: number, body: any): Promise<Response> {
  const fields: string[] = [];
  const values: any[] = [];

  if (body.title) { fields.push('title = ?'); values.push(body.title); }
  if (body.description) { fields.push('description = ?'); values.push(body.description); }
  if (body.status) { fields.push('status = ?'); values.push(body.status); }
  if (body.assigned_agents) { fields.push('assigned_agents = ?'); values.push(JSON.stringify(body.assigned_agents)); }

  if (fields.length === 0) return json({ error: 'No fields to update' }, 400);

  fields.push("updated_at = datetime('now')");
  values.push(goalId);

  const result = await env.DB.prepare(
    `UPDATE goals SET ${fields.join(', ')} WHERE id = ? RETURNING *`
  ).bind(...values).first();
  return json(result);
}

// ============================================================
// TASKS endpoints
// ============================================================

async function getTasks(
  env: Env,
  filters: { status: string | null; assignedTo: string | null; goalId: string | null }
): Promise<Response> {
  let query = 'SELECT * FROM tasks WHERE 1=1';
  const binds: any[] = [];

  if (filters.status) {
    query += ' AND status = ?';
    binds.push(filters.status);
  }
  if (filters.assignedTo) {
    query += ' AND assigned_to = ?';
    binds.push(filters.assignedTo);
  }
  if (filters.goalId) {
    query += ' AND goal_id = ?';
    binds.push(parseInt(filters.goalId));
  }

  query += ' ORDER BY created_at DESC';
  const stmt = env.DB.prepare(query);
  const result = binds.length > 0 ? await stmt.bind(...binds).all() : await stmt.all();
  return json(result.results);
}

async function getTask(env: Env, taskId: number): Promise<Response> {
  const result = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(taskId).first();
  if (!result) return json({ error: 'Task not found' }, 404);
  return json(result);
}

async function createTask(env: Env, body: any): Promise<Response> {
  const { title, description, assigned_to, goal_id, peer_reviewers, created_by, priority } = body;

  if (!title || !description || !created_by) {
    return json({ error: 'title, description, and created_by are required' }, 400);
  }

  const result = await env.DB.prepare(
    `INSERT INTO tasks (title, description, assigned_to, goal_id, peer_reviewers, created_by, priority)
     VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`
  ).bind(
    title,
    description,
    assigned_to || null,
    goal_id || null,
    JSON.stringify(peer_reviewers || []),
    created_by,
    priority || 'medium'
  ).first();

  await logActivity(env, created_by, 'task_created', 'task', (result as any)?.id);
  return json(result, 201);
}

async function updateTask(env: Env, taskId: number, body: any): Promise<Response> {
  const fields: string[] = [];
  const values: any[] = [];

  if (body.title) { fields.push('title = ?'); values.push(body.title); }
  if (body.description) { fields.push('description = ?'); values.push(body.description); }
  if (body.assigned_to !== undefined) { fields.push('assigned_to = ?'); values.push(body.assigned_to); }
  if (body.priority) { fields.push('priority = ?'); values.push(body.priority); }
  if (body.peer_reviewers) { fields.push('peer_reviewers = ?'); values.push(JSON.stringify(body.peer_reviewers)); }

  if (fields.length === 0) return json({ error: 'No fields to update' }, 400);

  fields.push("updated_at = datetime('now')");
  values.push(taskId);

  const result = await env.DB.prepare(
    `UPDATE tasks SET ${fields.join(', ')} WHERE id = ? RETURNING *`
  ).bind(...values).first();
  return json(result);
}

// ============================================================
// TASK TRANSITIONS - The workflow engine
// This is where we enforce the rules: who can move what, and when
// ============================================================

async function transitionTask(
  env: Env,
  taskId: number,
  newStatus: TaskStatus,
  agentId: string
): Promise<Response> {
  // 1. Get the current task
  const task = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(taskId).first() as Task | null;
  if (!task) return json({ error: 'Task not found' }, 404);

  const currentStatus = task.status as TaskStatus;

  // 2. Check if the transition is valid
  const allowed = VALID_TRANSITIONS[currentStatus];
  if (!allowed || !allowed.includes(newStatus)) {
    return json({
      error: `Cannot transition from "${currentStatus}" to "${newStatus}".`,
      allowed_transitions: allowed,
    }, 400);
  }

  // 3. Special gate: peer_review → review requires ALL peer reviewers to approve
  if (currentStatus === 'peer_review' && newStatus === 'review') {
    const reviewers: string[] = JSON.parse(task.peer_reviewers);
    const approvals: string[] = JSON.parse(task.peer_approvals);

    // Check every reviewer has approved
    const allApproved = reviewers.length > 0 && reviewers.every(r => approvals.includes(r));
    if (!allApproved) {
      return json({
        error: 'Cannot move to review: not all peer reviewers have approved.',
        reviewers,
        approvals,
        missing: reviewers.filter(r => !approvals.includes(r)),
      }, 400);
    }
  }

  // 4. Special gate: only "jon" (boss) can move tasks from review → approved
  if (currentStatus === 'review' && newStatus === 'approved') {
    if (agentId !== 'jon') {
      return json({ error: 'Only Jon (boss) can approve tasks in review.' }, 403);
    }
  }

  // 5. Special gate: only human can move to "done"
  if (newStatus === 'done') {
    if (agentId !== 'human') {
      return json({ error: 'Only a human can move tasks to done.' }, 403);
    }
  }

  // 6. Perform the transition
  await env.DB.prepare(
    "UPDATE tasks SET status = ?, updated_at = datetime('now') WHERE id = ?"
  ).bind(newStatus, taskId).run();

  // 7. Log it (use null for "human" since it's not in the agents table)
  await logActivity(env, agentId === 'human' ? null : agentId, 'task_transitioned', 'task', taskId, {
    from: currentStatus,
    triggered_by: agentId,
    to: newStatus,
  });

  // Return the updated task
  const updated = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(taskId).first();
  return json(updated);
}

// ============================================================
// PEER REVIEW - Approve a task in peer_review
// ============================================================

async function approvePeerReview(env: Env, taskId: number, agentId: string): Promise<Response> {
  // Get the task
  const task = await env.DB.prepare('SELECT * FROM tasks WHERE id = ?').bind(taskId).first() as Task | null;
  if (!task) return json({ error: 'Task not found' }, 404);

  // Must be in peer_review status
  if (task.status !== 'peer_review') {
    return json({ error: 'Task is not in peer_review status' }, 400);
  }

  // Agent must be an assigned reviewer
  const reviewers: string[] = JSON.parse(task.peer_reviewers);
  if (!reviewers.includes(agentId)) {
    return json({ error: `Agent "${agentId}" is not assigned as a peer reviewer` }, 403);
  }

  // Add approval (avoid duplicates)
  const approvals: string[] = JSON.parse(task.peer_approvals);
  if (!approvals.includes(agentId)) {
    approvals.push(agentId);
  }

  // Update the task
  await env.DB.prepare(
    "UPDATE tasks SET peer_approvals = ?, updated_at = datetime('now') WHERE id = ?"
  ).bind(JSON.stringify(approvals), taskId).run();

  // Log it
  await logActivity(env, agentId, 'peer_approved', 'task', taskId);

  // Also create an approval comment
  await env.DB.prepare(
    'INSERT INTO comments (task_id, agent_id, content, type) VALUES (?, ?, ?, ?)'
  ).bind(taskId, agentId, `Peer review approved by ${agentId}`, 'approval').run();

  // Check if all reviewers have now approved
  const allApproved = reviewers.every(r => approvals.includes(r));

  return json({
    success: true,
    approvals,
    reviewers,
    all_approved: allApproved,
    message: allApproved
      ? 'All peer reviewers have approved! Task can now move to review.'
      : `${approvals.length}/${reviewers.length} approvals received.`,
  });
}

// ============================================================
// COMMENTS endpoints
// ============================================================

async function getComments(env: Env, taskId: number): Promise<Response> {
  const result = await env.DB.prepare(
    'SELECT * FROM comments WHERE task_id = ? ORDER BY created_at ASC'
  ).bind(taskId).all();
  return json(result.results);
}

async function createComment(env: Env, taskId: number, body: any): Promise<Response> {
  const { agent_id, content, type } = body;
  if (!agent_id || !content) {
    return json({ error: 'agent_id and content are required' }, 400);
  }
  const result = await env.DB.prepare(
    'INSERT INTO comments (task_id, agent_id, content, type) VALUES (?, ?, ?, ?) RETURNING *'
  ).bind(taskId, agent_id, content, type || 'comment').first();
  await logActivity(env, agent_id, 'comment_created', 'comment', (result as any)?.id);
  return json(result, 201);
}

// ============================================================
// DOCUMENTS endpoints
// ============================================================

async function getDocuments(env: Env, taskId: number): Promise<Response> {
  const result = await env.DB.prepare(
    'SELECT * FROM documents WHERE task_id = ? ORDER BY created_at DESC'
  ).bind(taskId).all();
  return json(result.results);
}

async function createDocument(env: Env, taskId: number, body: any): Promise<Response> {
  const { agent_id, title, content, type } = body;
  if (!agent_id || !title || !content) {
    return json({ error: 'agent_id, title, and content are required' }, 400);
  }
  const result = await env.DB.prepare(
    'INSERT INTO documents (task_id, agent_id, title, content, type) VALUES (?, ?, ?, ?, ?) RETURNING *'
  ).bind(taskId, agent_id, title, content, type || 'draft').first();
  await logActivity(env, agent_id, 'document_created', 'document', (result as any)?.id);
  return json(result, 201);
}

// ============================================================
// ACTIVITY LOG endpoint
// ============================================================

async function getActivity(
  env: Env,
  filters: { limit: number; agentId: string | null }
): Promise<Response> {
  let query = 'SELECT * FROM activity_log';
  const binds: any[] = [];

  if (filters.agentId) {
    query += ' WHERE agent_id = ?';
    binds.push(filters.agentId);
  }

  query += ' ORDER BY created_at DESC LIMIT ?';
  binds.push(filters.limit);

  const stmt = env.DB.prepare(query);
  const result = binds.length > 0 ? await stmt.bind(...binds).all() : await stmt.all();
  return json(result.results);
}

// ============================================================
// DASHBOARD - Overview of the whole system
// ============================================================

async function getDashboard(env: Env): Promise<Response> {
  // Get all agents with their statuses
  const agents = await env.DB.prepare('SELECT id, name, role, status, last_heartbeat FROM agents').all();

  // Count tasks by status
  const taskCounts = await env.DB.prepare(
    'SELECT status, COUNT(*) as count FROM tasks GROUP BY status'
  ).all();

  // Recent activity (last 20 events)
  const recentActivity = await env.DB.prepare(
    'SELECT * FROM activity_log ORDER BY created_at DESC LIMIT 20'
  ).all();

  // Active goals count
  const goalCount = await env.DB.prepare(
    "SELECT COUNT(*) as count FROM goals WHERE status = 'active'"
  ).first();

  return json({
    agents: agents.results,
    task_counts: taskCounts.results,
    active_goals: (goalCount as any)?.count || 0,
    recent_activity: recentActivity.results,
  });
}
