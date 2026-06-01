// =============================================================
// Heartbeat Server
// Runs inside the container. Receives heartbeat triggers from
// the Cloudflare Worker and runs OpenClaw with the appropriate
// agent personality.
//
// Flow:
// 1. Worker sends POST /heartbeat with { agentId, soul, heartbeat, agents, workerUrl }
// 2. We write the personality files to a temp workspace
// 3. We run OpenClaw in headless/print mode with the heartbeat prompt
// 4. OpenClaw calls back to the Worker API to read/write tasks
// =============================================================

const express = require('express');
const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json({ limit: '1mb' }));

// Track if an agent is currently running (prevent double-runs)
let currentlyRunning = null;

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    currently_running: currentlyRunning,
  });
});

// Diagnostic endpoint — checks if Claude Code CLI is installed and working
// Call this to debug issues without triggering a full agent heartbeat
app.get('/diagnose', async (req, res) => {
  const checks = {};

  // Check 1: Is the `claude` CLI installed?
  try {
    const version = execSync('claude --version 2>&1', { timeout: 10000 }).toString().trim();
    checks.claude_installed = { ok: true, version };
  } catch (err) {
    checks.claude_installed = { ok: false, error: err.message, stderr: err.stderr?.toString() };
  }

  // Check 2: Can we reach the internet? (DNS + HTTPS)
  try {
    const curl = execSync('curl -s -o /dev/null -w "%{http_code}" https://api.anthropic.com 2>&1', { timeout: 10000 }).toString().trim();
    checks.internet = { ok: true, http_code: curl };
  } catch (err) {
    checks.internet = { ok: false, error: err.message };
  }

  // Check 3: HOME and workspace directories
  checks.environment = {
    HOME: process.env.HOME || 'NOT SET',
    NODE_VERSION: process.version,
    cwd: process.cwd(),
    workspace_exists: fs.existsSync('/workspace'),
  };

  // Check 4: Can git work?
  try {
    const gitVersion = execSync('git --version 2>&1', { timeout: 5000 }).toString().trim();
    checks.git = { ok: true, version: gitVersion };
  } catch (err) {
    checks.git = { ok: false, error: err.message };
  }

  res.json({ checks });
});

// Main heartbeat endpoint
app.post('/heartbeat', async (req, res) => {
  const { agentId, soul, heartbeat, agents, workerUrl, apiSecret, anthropicApiKey } = req.body;

  // Validate required fields
  if (!agentId || !soul || !heartbeat || !workerUrl || !anthropicApiKey) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Don't run two agents at the same time
  if (currentlyRunning) {
    return res.status(409).json({
      error: `Agent "${currentlyRunning}" is currently running. Try again later.`,
    });
  }

  console.log(`\n=== Heartbeat triggered for agent: ${agentId} ===`);
  currentlyRunning = agentId;

  try {
    // Create a workspace for this agent
    const workDir = `/workspace/${agentId}`;
    fs.mkdirSync(workDir, { recursive: true });

    // Initialize git repo if not already done — Claude Code requires a git repo
    const gitDir = path.join(workDir, '.git');
    if (!fs.existsSync(gitDir)) {
      console.log(`Initializing git repo in ${workDir}...`);
      execSync('git init && git config user.email "agent@agentic-kanban.dev" && git config user.name "AgentBot"', {
        cwd: workDir,
        timeout: 10000,
      });
    }

    // Write personality files from the base64-decoded content
    fs.writeFileSync(path.join(workDir, 'SOUL.md'), soul);
    fs.writeFileSync(path.join(workDir, 'HEARTBEAT.md'), heartbeat);
    if (agents) {
      fs.writeFileSync(path.join(workDir, 'AGENTS.md'), agents);
    }

    // Write a CLAUDE.md that tells OpenClaw about the API
    const claudeMd = `# AgenticKanban Agent Workspace

You are agent "${agentId}". Read SOUL.md for your personality and HEARTBEAT.md for your instructions.

## API Access
Base URL: ${workerUrl}
Auth Header: Authorization: Bearer ${apiSecret || 'none'}

Use curl or fetch to call the API endpoints described in your HEARTBEAT.md.
All endpoints return JSON.

## Important Rules
- Follow your HEARTBEAT.md checklist step by step
- Always set your status to "working" first and "idle" when done
- Read AGENTS.md to understand your teammates
- Save your work as documents attached to tasks
`;
    fs.writeFileSync(path.join(workDir, 'CLAUDE.md'), claudeMd);

    // Make an initial git commit so Claude Code has a clean working tree
    execSync('git add -A && git commit -m "Agent workspace setup" --allow-empty 2>/dev/null || true', {
      cwd: workDir,
      timeout: 10000,
    });

    // Build the prompt that tells OpenClaw what to do
    const prompt = `You are ${agentId}. Read your SOUL.md, HEARTBEAT.md, and AGENTS.md files, then execute your heartbeat protocol. Use the API at ${workerUrl} (add header "Authorization: Bearer ${apiSecret || 'none'}") to interact with the kanban board. Follow the checklist in HEARTBEAT.md precisely.`;

    // Run Claude Code in headless/print mode
    // --print makes it non-interactive (runs the prompt and exits)
    // --dangerously-skip-permissions allows bash/curl without asking
    console.log(`Running Claude Code for ${agentId}...`);

    const result = execSync(
      `claude --print --dangerously-skip-permissions "${prompt.replace(/"/g, '\\"')}"`,
      {
        cwd: workDir,
        env: {
          ...process.env,
          HOME: process.env.HOME || '/home/agent',
          ANTHROPIC_API_KEY: anthropicApiKey,
        },
        timeout: 10 * 60 * 1000, // 10 minute timeout per heartbeat
        maxBuffer: 10 * 1024 * 1024, // 10MB output buffer
        stdio: ['pipe', 'pipe', 'pipe'], // Capture stdin, stdout, stderr separately
      }
    );

    const output = result.toString();
    console.log(`Agent ${agentId} completed. Output length: ${output.length}`);

    res.json({
      success: true,
      agentId,
      output_length: output.length,
      output_preview: output.substring(0, 1000),
    });
  } catch (error) {
    // Capture FULL stdout and stderr from the failed command
    const stdout = error.stdout?.toString() || '';
    const stderr = error.stderr?.toString() || '';
    const exitCode = error.status;

    console.error(`Agent ${agentId} failed (exit code ${exitCode}):`);
    console.error(`STDERR: ${stderr.substring(0, 2000)}`);
    console.error(`STDOUT: ${stdout.substring(0, 2000)}`);

    res.status(500).json({
      error: `Agent ${agentId} failed`,
      exit_code: exitCode,
      stderr: stderr.substring(0, 2000),
      stdout: stdout.substring(0, 2000),
      message: error.message?.substring(0, 500),
    });
  } finally {
    currentlyRunning = null;
  }
});

// Start the server
const PORT = 8080;
app.listen(PORT, () => {
  console.log(`Heartbeat server listening on port ${PORT}`);
  console.log('Waiting for heartbeat triggers from Worker...');
});
