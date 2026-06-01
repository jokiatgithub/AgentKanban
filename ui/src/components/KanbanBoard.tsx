import type { Task, Goal, Agent, TaskStatus } from '../types';
import { TASK_STATUSES } from '../types';
import { STATUS_COLORS, STATUS_LABELS } from '../lib/constants';
import TaskCard from './TaskCard';

// ---------------------------------------------------------------------------
// KanbanBoard — The main area of the dashboard.
//
// Renders one vertical column per TaskStatus (in TASK_STATUSES order).
// Each column shows a header with a colored dot, label, task count, and a
// "+" button to create a new task in that column. The body is a scrollable
// list of <TaskCard> components. Empty columns show a friendly placeholder.
// ---------------------------------------------------------------------------

interface KanbanBoardProps {
  tasks: Task[];
  goals: Goal[];
  agents: Agent[];
  /** Called when the user clicks a task card to open its details */
  onTaskClick: (task: Task) => void;
  /** Called when the user clicks the "+" button in a column header */
  onCreateTask: (status: TaskStatus) => void;
}

export default function KanbanBoard({
  tasks,
  goals,
  onTaskClick,
  onCreateTask,
}: KanbanBoardProps) {
  return (
    <div className="flex-1 overflow-x-auto">
      {/* Horizontal row of columns */}
      <div className="flex gap-3 p-4 h-full min-w-max">
        {TASK_STATUSES.map((status) => {
          // Filter tasks belonging to this column
          const columnTasks = tasks.filter((t) => t.status === status);
          const dotColor = STATUS_COLORS[status] ?? '#6b7280';
          const label = STATUS_LABELS[status] ?? status;

          return (
            <div
              key={status}
              className="
                flex flex-col min-w-[220px] max-w-[280px] w-[260px]
                bg-[#0d0d14]/50 rounded-xl
              "
            >
              {/* ── Column header ────────────────────────────────── */}
              <div className="flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2">
                  {/* Colored status dot */}
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: dotColor }}
                  />

                  {/* Status label */}
                  <span className="text-xs font-semibold text-gray-300 uppercase tracking-wide">
                    {label}
                  </span>

                  {/* Task count */}
                  <span className="text-[10px] bg-[#1e1e2e] text-gray-500 px-1.5 py-0.5 rounded-full">
                    {columnTasks.length}
                  </span>
                </div>

                {/* Add task button */}
                <button
                  onClick={() => onCreateTask(status)}
                  className="text-gray-500 hover:text-white text-lg leading-none cursor-pointer"
                  title={`Create task in ${label}`}
                >
                  +
                </button>
              </div>

              {/* ── Column body: scrollable task list ────────────── */}
              <div className="flex-1 overflow-y-auto px-2 pb-2 flex flex-col gap-2">
                {columnTasks.length > 0 ? (
                  columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      goals={goals}
                      onClick={() => onTaskClick(task)}
                    />
                  ))
                ) : (
                  /* Empty column placeholder */
                  <div className="flex flex-col items-center justify-center py-8 text-gray-600">
                    {/* Envelope / mail icon */}
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mb-2 opacity-40"
                    >
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="M22 7l-10 7L2 7" />
                    </svg>
                    <span className="text-xs">No tasks yet</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
