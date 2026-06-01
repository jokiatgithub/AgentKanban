// =============================================================
// Agent Scheduler
// Determines which agent runs at what time.
// Uses a staggered schedule so agents take turns in the single container.
//
// The cron fires every 2 minutes. We use the minute of the hour
// to determine which agent to wake:
//
// Minute 0, 14, 28, 42, 56  → Jon (boss goes first every cycle)
// Minute 2, 16, 30, 44, 58  → Tyrion
// Minute 4, 18, 32, 46      → Varys
// Minute 6, 20, 34, 48      → Daenerys
// Minute 8, 22, 36, 50      → Arya
// Minute 10, 24, 38, 52     → Sansa
// Minute 12, 26, 40, 54     → Sandor
//
// This means each agent runs ~4 times per hour (every 14 minutes).
// With a single container, agents queue up if one runs long.
// =============================================================

// The 7 agents in heartbeat order
// Jon goes first because he's the boss - he creates tasks others need
export const AGENT_SCHEDULE = [
  'jon',       // index 0
  'tyrion',    // index 1
  'varys',     // index 2
  'daenerys',  // index 3
  'arya',      // index 4
  'sansa',     // index 5
  'sandor',    // index 6
] as const;

/**
 * Given a minute (0-59), determine which agent should run.
 * Returns the agent ID or null if no agent is scheduled.
 */
export function getScheduledAgent(minute: number): string | null {
  // Each cycle is 14 minutes (7 agents x 2 minutes each)
  // Within a cycle, agent index = floor(minuteWithinCycle / 2)
  const minuteInCycle = minute % 14;
  const agentIndex = Math.floor(minuteInCycle / 2);

  if (agentIndex >= AGENT_SCHEDULE.length) return null;
  return AGENT_SCHEDULE[agentIndex];
}

/**
 * Get the full schedule for an hour (for debugging/dashboard)
 */
export function getHourlySchedule(): Array<{ minute: number; agent: string | null }> {
  const schedule = [];
  for (let m = 0; m < 60; m += 2) {
    schedule.push({ minute: m, agent: getScheduledAgent(m) });
  }
  return schedule;
}
