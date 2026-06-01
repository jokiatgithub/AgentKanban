// =============================================================
// AgentContainer - Cloudflare Container Durable Object
//
// How Cloudflare Containers work:
// 1. You define a class that extends Container (from @cloudflare/containers)
// 2. Cloudflare creates a Durable Object for each "instance"
// 3. When you call getContainer(env.BINDING, id), it gives you a handle
// 4. You call .fetch() on that handle to send HTTP requests to the container
// 5. The container auto-starts on first request and sleeps after inactivity
//
// We use ONE container instance (id: "agents") for all 7 agents.
// The heartbeat server inside handles one agent at a time.
// =============================================================

import { Container } from '@cloudflare/containers';

export class AgentContainer extends Container {
  // The port our heartbeat-server.js listens on inside the container
  defaultPort = 8080;

  // Sleep after 15 minutes of no requests (saves cost)
  sleepAfter = '15m';
}
