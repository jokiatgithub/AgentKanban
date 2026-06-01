# AgenticKanban - Single container running all 7 agents
# Uses Node.js 20 + Claude Code (headless)
# One container handles all agents - personality injected per heartbeat

FROM node:20-slim

# Install git (required by Claude Code) and curl (for API calls)
RUN apt-get update && apt-get install -y git curl && rm -rf /var/lib/apt/lists/*

# Install Claude Code globally (headless mode via --print flag)
RUN npm install -g @anthropic-ai/claude-code@latest

WORKDIR /app

# Copy container-specific package.json and install deps
# Note: build context is the container/ directory itself
COPY package.json ./package.json
RUN npm install

# Copy the heartbeat server
COPY heartbeat-server.js ./heartbeat-server.js

# Copy the entrypoint script
COPY entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

# Create a non-root user — Claude Code refuses --dangerously-skip-permissions as root
RUN useradd -m -s /bin/bash agent && \
    mkdir -p /workspace && \
    chown -R agent:agent /workspace /app

# Switch to the non-root user
USER agent

# The server listens on port 8080 for heartbeat triggers
EXPOSE 8080

# Entrypoint sets up workspace then starts the server
ENTRYPOINT ["./entrypoint.sh"]
