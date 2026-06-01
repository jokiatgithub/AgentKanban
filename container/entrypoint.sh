#!/bin/bash
# =============================================================
# AgenticKanban Container Entrypoint
# Sets up the workspace for Claude Code, then starts the HTTP server
# that listens for heartbeat triggers from the Cloudflare Worker.
# =============================================================

set -e

echo "=== AgenticKanban Container Starting ==="
echo "Running as user: $(whoami)"
echo "HOME: $HOME"

# Create workspace (already owned by 'agent' user from Dockerfile)
mkdir -p /workspace

# Start the heartbeat HTTP server
echo "Starting heartbeat server on port 8080..."
exec node /app/heartbeat-server.js
