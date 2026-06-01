import type { Task, Goal } from '../types';
import { AGENT_META, PRIORITY_COLORS } from '../lib/constants';
import { timeAgo } from '../lib/helpers';

// ---------------------------------------------------------------------------
// TaskCard — A single task card rendered inside a KanbanBoard column.
//
// Displays the task title, optional goal tag, a document icon if the task
// has documents, the assigned agent's emoji, a priority badge, and a
// relative timestamp. The entire card is clickable.
// ---------------------------------------------------------------------------

interface TaskCardProps {
  task: Task;
  goals: Goal[];
  onClick: () => void;
}

export default function TaskCard({ task, goals, onClick }: TaskCardProps) {
  // Look up the goal this task belongs to (if any)
  const goal = task.goal_id ? goals.find((g) => g.id === task.goal_id) : null;

  // Look up the assigned agent's display info
  const agentMeta = task.assigned_to ? AGENT_META[task.assigned_to] : null;

  // Priority badge color info
  const priority = PRIORITY_COLORS[task.priority] ?? PRIORITY_COLORS.medium;

  return (
    <div
      onClick={onClick}
      className="
        bg-[#111118] border border-[#1e1e2e] rounded-lg p-3
        cursor-pointer hover:bg-[#1a1a24] transition-colors
        flex flex-col gap-2
      "
    >
      {/* ── Task title ──────────────────────────────────────────── */}
      <span className="text-sm text-white font-medium leading-snug">
        {task.title}
      </span>

      {/* ── Goal tag + Document icon row ────────────────────────── */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Goal badge (shown only when the task belongs to a goal) */}
        {goal && (
          <span className="text-[10px] bg-[#1a1a24] text-gray-400 border border-[#1e1e2e] px-1.5 py-0.5 rounded">
            {goal.title.length > 20 ? goal.title.slice(0, 20) + '...' : goal.title}
          </span>
        )}

        {/* Document icon — a small blue page icon. We show it if the task *may*
            have documents. Since the card doesn't load docs itself, we just
            show the icon as a visual hint — the parent can decide to pass
            a flag in the future. For now we always show a subtle icon. */}
        {/* The icon is intentionally always rendered as a small indicator;
            removing it entirely is fine if you only want it conditionally. */}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-50"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      </div>

      {/* ── Bottom row: agent emoji + priority badge + timestamp ── */}
      <div className="flex items-center justify-between mt-1">
        <div className="flex items-center gap-2">
          {/* Assigned agent emoji */}
          {agentMeta && (
            <span className="text-sm" title={agentMeta.name}>
              {agentMeta.emoji}
            </span>
          )}

          {/* Priority badge — small colored circle with a letter */}
          <span
            className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold"
            style={{
              backgroundColor: priority.bg,
              color: priority.text,
            }}
            title={`Priority: ${task.priority}`}
          >
            {priority.label}
          </span>
        </div>

        {/* Relative timestamp */}
        <span className="text-[10px] text-gray-600">
          {timeAgo(task.updated_at)}
        </span>
      </div>
    </div>
  );
}
