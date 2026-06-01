import type { Agent } from '../types';
import { AGENT_META } from '../lib/constants';

// ---------------------------------------------------------------------------
// AgentBar — Horizontal bar at the top of the dashboard showing agent pills.
//
// Each pill displays the agent's emoji, name, and a colored status dot.
// Clicking a pill filters the board by that agent (click again to deselect).
// The right side shows how many goals are currently active.
// ---------------------------------------------------------------------------

interface AgentBarProps {
  /** All agents loaded from the API */
  agents: Agent[];
  /** Currently-selected agent id (null = no filter) */
  selectedAgent: string | null;
  /** Toggle agent selection */
  onSelectAgent: (id: string | null) => void;
  /** Number of goals with status "active" — displayed on the right side */
  activeGoals: number;
}

/** Map an agent's status to a Tailwind-compatible color for the status dot */
function statusDotColor(status: string): string {
  switch (status) {
    case 'idle':
      return '#22c55e'; // green
    case 'working':
      return '#eab308'; // yellow
    case 'error':
      return '#ef4444'; // red
    default:
      return '#6b7280'; // gray fallback
  }
}

export default function AgentBar({
  agents,
  selectedAgent,
  onSelectAgent,
  activeGoals,
}: AgentBarProps) {
  return (
    <div
      className="
        flex items-center gap-2 px-4 py-2
        bg-[#0d0d14] border-b border-[#1e1e2e]
        overflow-x-auto
      "
    >
      {/* ── Label on the far left ─────────────────────────── */}
      <div className="flex items-center gap-1.5 shrink-0 mr-2">
        {/* Small green dot */}
        <span
          className="inline-block w-2 h-2 rounded-full"
          style={{ backgroundColor: '#22c55e' }}
        />
        <span className="text-xs font-semibold tracking-widest text-gray-400 uppercase">
          Agents
        </span>
      </div>

      {/* ── Agent pills ───────────────────────────────────── */}
      {agents.map((agent) => {
        // Look up display info — fall back to the first letter of the name
        const meta = AGENT_META[agent.id];
        const emoji = meta?.emoji ?? agent.name.charAt(0).toUpperCase();
        const displayName = meta?.name ?? agent.name;
        const isSelected = selectedAgent === agent.id;

        return (
          <button
            key={agent.id}
            onClick={() =>
              // Toggle: if already selected, deselect (null); otherwise select
              onSelectAgent(isSelected ? null : agent.id)
            }
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm
              shrink-0 cursor-pointer transition-colors
              bg-[#1a1a24] border
              ${
                isSelected
                  ? 'border-blue-500 text-white'       // highlighted when active
                  : 'border-[#1e1e2e] text-gray-300 hover:border-gray-600'
              }
            `}
          >
            {/* Agent emoji */}
            <span className="text-base">{emoji}</span>

            {/* Agent name */}
            <span className="whitespace-nowrap">{displayName}</span>

            {/* Status dot */}
            <span
              className="inline-block w-2 h-2 rounded-full ml-1"
              style={{ backgroundColor: statusDotColor(agent.status) }}
            />
          </button>
        );
      })}

      {/* ── Spacer pushes the goal count to the right ────── */}
      <div className="flex-1" />

      {/* ── Active goals count ────────────────────────────── */}
      <div className="flex items-center gap-1.5 shrink-0 text-gray-400 text-sm">
        {/* Sparkle icon (unicode) */}
        <span className="text-yellow-400">✦</span>
        <span>
          {activeGoals} active goal{activeGoals !== 1 ? 's' : ''}
        </span>
      </div>
    </div>
  );
}
