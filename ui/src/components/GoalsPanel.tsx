import type { Goal, Task, Agent } from '../types';
import { AGENT_META } from '../lib/constants';
import { parseJsonArray, truncate } from '../lib/helpers';

// ---------------------------------------------------------------------------
// GoalsPanel — Collapsible left sidebar that lists all goals.
//
// Each goal card shows its title, status badge, progress bar (based on how
// many tasks tied to this goal are "done"), and the emojis of assigned agents.
// Clicking a goal filters the kanban board; clicking again deselects it.
// ---------------------------------------------------------------------------

interface GoalsPanelProps {
  goals: Goal[];
  tasks: Task[];
  agents: Agent[];
  /** Currently-selected goal id (null = no filter) */
  selectedGoal: number | null;
  onSelectGoal: (id: number | null) => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (id: number) => void;
  onCreateGoal: () => void;
  /** Whether the panel is collapsed (narrow) */
  collapsed: boolean;
  onToggleCollapse: () => void;
}

/** Map a GoalStatus to badge styling */
function goalStatusBadge(status: string): { bg: string; text: string; label: string } {
  switch (status) {
    case 'active':
      return { bg: 'bg-green-900/40', text: 'text-green-400', label: 'Active' };
    case 'paused':
      return { bg: 'bg-yellow-900/40', text: 'text-yellow-400', label: 'Paused' };
    case 'completed':
      return { bg: 'bg-gray-800/40', text: 'text-gray-400', label: 'Completed' };
    default:
      return { bg: 'bg-gray-800/40', text: 'text-gray-400', label: status };
  }
}

export default function GoalsPanel({
  goals,
  tasks,
  selectedGoal,
  onSelectGoal,
  onEditGoal,
  onDeleteGoal,
  onCreateGoal,
  collapsed,
  onToggleCollapse,
}: GoalsPanelProps) {
  // ── Collapsed state: show a narrow strip with a toggle button ──────────
  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-4 px-1 bg-[#0d0d14] border-r border-[#1e1e2e] w-10 shrink-0">
        <button
          onClick={onToggleCollapse}
          className="text-gray-400 hover:text-white text-lg cursor-pointer"
          title="Expand goals panel"
        >
          ›
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-64 shrink-0 bg-[#0d0d14] border-r border-[#1e1e2e] overflow-y-auto">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-[#1e1e2e]">
        <div className="flex items-center gap-2">
          {/* Collapse arrow */}
          <button
            onClick={onToggleCollapse}
            className="text-gray-400 hover:text-white text-sm cursor-pointer"
            title="Collapse goals panel"
          >
            ‹
          </button>

          <span className="text-xs font-semibold tracking-widest text-gray-400 uppercase">
            Goals
          </span>

          {/* Count badge */}
          <span className="text-[10px] bg-[#1e1e2e] text-gray-400 px-1.5 py-0.5 rounded-full">
            {goals.length}
          </span>
        </div>

        {/* Create goal button */}
        <button
          onClick={onCreateGoal}
          className="text-gray-400 hover:text-white text-lg leading-none cursor-pointer"
          title="Create goal"
        >
          +
        </button>
      </div>

      {/* ── "Clear filter" link when a goal is selected ───────────── */}
      {selectedGoal !== null && (
        <button
          onClick={() => onSelectGoal(null)}
          className="text-xs text-blue-400 hover:text-blue-300 px-3 py-1.5 text-left cursor-pointer"
        >
          Clear filter (1)
        </button>
      )}

      {/* ── Goal cards ────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1 p-2">
        {goals.map((goal) => {
          // Count how many tasks belong to this goal and how many are done
          const goalTasks = tasks.filter((t) => t.goal_id === goal.id);
          const doneTasks = goalTasks.filter((t) => t.status === 'done');
          const total = goalTasks.length;
          const done = doneTasks.length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          // Parse assigned agents from the JSON string
          const agentIds = parseJsonArray(goal.assigned_agents);

          // Status badge colors
          const badge = goalStatusBadge(goal.status);

          const isSelected = selectedGoal === goal.id;

          return (
            <div
              key={goal.id}
              onClick={() => onSelectGoal(isSelected ? null : goal.id)}
              className={`
                rounded-lg p-3 cursor-pointer transition-colors
                bg-[#111118] border
                ${
                  isSelected
                    ? 'border-l-2 border-l-blue-500 border-[#1e1e2e]'
                    : 'border-[#1e1e2e] hover:bg-[#1a1a24]'
                }
              `}
            >
              {/* Top row: title + action buttons */}
              <div className="flex items-start justify-between gap-1">
                <span className="text-sm text-white font-medium leading-snug">
                  {truncate(goal.title, 40)}
                </span>

                {/* Edit & Delete buttons (stop propagation so they don't select the goal) */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditGoal(goal);
                    }}
                    className="text-gray-500 hover:text-white text-xs cursor-pointer"
                    title="Edit goal"
                  >
                    {/* Pencil SVG icon */}
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                    </svg>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteGoal(goal.id);
                    }}
                    className="text-gray-500 hover:text-red-400 text-xs cursor-pointer"
                    title="Delete goal"
                  >
                    {/* Trash SVG icon */}
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Status badge */}
              <span
                className={`inline-block text-[10px] px-1.5 py-0.5 rounded mt-1.5 ${badge.bg} ${badge.text}`}
              >
                {badge.label}
              </span>

              {/* Progress text: "X/Y (Z%)" */}
              <div className="text-[11px] text-gray-500 mt-2">
                {done}/{total} ({pct}%)
              </div>

              {/* Progress bar */}
              <div className="w-full h-1 bg-[#1e1e2e] rounded-full mt-1 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor:
                      pct === 100
                        ? '#22c55e'
                        : pct > 50
                        ? '#eab308'
                        : '#3b82f6',
                  }}
                />
              </div>

              {/* Assigned agent emojis */}
              {agentIds.length > 0 && (
                <div className="flex items-center gap-1 mt-2">
                  {agentIds.map((agentId) => {
                    const meta = AGENT_META[agentId];
                    return (
                      <span
                        key={agentId}
                        className="text-sm"
                        title={meta?.name ?? agentId}
                      >
                        {meta?.emoji ?? agentId.charAt(0).toUpperCase()}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Empty state */}
        {goals.length === 0 && (
          <div className="text-center text-gray-600 text-xs py-6">
            No goals yet. Click + to create one.
          </div>
        )}
      </div>
    </div>
  );
}
