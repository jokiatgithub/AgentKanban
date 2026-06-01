import { useState, useRef } from 'react';
import type {
  Task,
  Goal,
  Agent,
  Comment,
  Document,
  TaskStatus,
  Priority,
  TaskUpdate,
} from '../types';
import { TASK_STATUSES, VALID_TRANSITIONS } from '../types';
import {
  AGENT_META,
  STATUS_COLORS,
  STATUS_LABELS,
  PRIORITY_COLORS,
} from '../lib/constants';
import { timeAgo } from '../lib/helpers';

// ---------------------------------------------------------------------------
// TaskDetailModal — Full overlay showing every detail of a single task.
//
// Sections (top to bottom):
//  1. Badges: priority, goal tag, status
//  2. Title
//  3. Description (editable)
//  4. Documents (collapsible)
//  5. Status / Priority / Due date dropdowns
//  6. Assigned To agent grid
//  7. Comments list with pagination
//  8. Comment input bar
// ---------------------------------------------------------------------------

interface TaskDetailModalProps {
  task: Task;
  goals: Goal[];
  agents: Agent[];
  comments: Comment[];
  documents: Document[];
  onClose: () => void;
  onTransition: (taskId: number, status: TaskStatus, agentId: string) => void;
  onUpdateTask: (taskId: number, updates: TaskUpdate) => void;
  onAddComment: (taskId: number, content: string) => void;
  onViewDocument: (doc: Document) => void;
}

/** How many comments to show per "page" in the comments section */
const COMMENTS_PER_PAGE = 5;

export default function TaskDetailModal({
  task,
  goals,
  agents,
  comments,
  documents,
  onClose,
  onTransition,
  onUpdateTask,
  onAddComment,
  onViewDocument,
}: TaskDetailModalProps) {
  // ── Local state ─────────────────────────────────────────────────────────
  const [docsExpanded, setDocsExpanded] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [visibleComments, setVisibleComments] = useState(COMMENTS_PER_PAGE);
  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState(task.description);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);

  // ── Derived data ────────────────────────────────────────────────────────
  const goal = task.goal_id ? goals.find((g) => g.id === task.goal_id) : null;
  const priorityInfo = PRIORITY_COLORS[task.priority] ?? PRIORITY_COLORS.medium;
  const statusColor = STATUS_COLORS[task.status] ?? '#6b7280';
  const statusLabel = STATUS_LABELS[task.status] ?? task.status;

  // Reverse so newest comments appear at the top
  const sortedComments = [...comments].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const shownComments = sortedComments.slice(0, visibleComments);
  const remaining = sortedComments.length - visibleComments;

  // ── Handlers ────────────────────────────────────────────────────────────

  /** Send a comment when the user presses Enter (Shift+Enter = newline) */
  function handleCommentKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitComment();
    }
  }

  function submitComment() {
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onAddComment(task.id, trimmed);
    setCommentText('');
  }

  function saveDescription() {
    onUpdateTask(task.id, { description: descriptionDraft });
    setEditingDescription(false);
  }

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    /* Backdrop — dims the rest of the screen */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={onClose} // clicking outside closes the modal
    >
      {/* Modal container — stop propagation so clicks inside don't close it */}
      <div
        className="
          relative w-full max-w-2xl max-h-[90vh] overflow-y-auto
          bg-[#111118] rounded-xl border border-[#1e1e2e]
          mx-4 p-6
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Close button (top-right) ─────────────────────────────── */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-white text-lg cursor-pointer"
        >
          ✕
        </button>

        {/* ================================================================
            SECTION 1 — Top badges: Priority, Goal tag, Status
            ================================================================ */}
        <div className="flex items-center gap-2 flex-wrap mb-3">
          {/* Priority badge */}
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded"
            style={{ backgroundColor: priorityInfo.bg, color: priorityInfo.text }}
          >
            {task.priority.toUpperCase()}
          </span>

          {/* Goal tag */}
          {goal && (
            <span className="text-[11px] bg-[#1a1a24] text-gray-400 border border-[#1e1e2e] px-2 py-0.5 rounded">
              {goal.title}
            </span>
          )}

          {/* Status tag */}
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded"
            style={{
              backgroundColor: statusColor + '22', // translucent version
              color: statusColor,
            }}
          >
            {statusLabel}
          </span>
        </div>

        {/* ================================================================
            SECTION 2 — Title
            ================================================================ */}
        <h2 className="text-xl font-bold text-white mb-4">{task.title}</h2>

        {/* ================================================================
            SECTION 3 — Description
            ================================================================ */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-semibold tracking-widest text-gray-500 uppercase">
              Description
            </span>
            <button
              onClick={() => {
                if (editingDescription) {
                  saveDescription();
                } else {
                  setEditingDescription(true);
                }
              }}
              className="text-gray-500 hover:text-white cursor-pointer"
              title={editingDescription ? 'Save description' : 'Edit description'}
            >
              {editingDescription ? (
                <span className="text-xs text-blue-400">Save</span>
              ) : (
                /* Pencil icon */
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
              )}
            </button>
          </div>

          {editingDescription ? (
            <textarea
              value={descriptionDraft}
              onChange={(e) => setDescriptionDraft(e.target.value)}
              className="
                w-full bg-[#0d0d14] border border-[#1e1e2e] rounded-lg p-3
                text-sm text-gray-300 resize-y min-h-[80px]
                focus:outline-none focus:border-blue-500
              "
            />
          ) : (
            <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">
              {task.description || 'No description provided.'}
            </p>
          )}
        </div>

        {/* ================================================================
            SECTION 4 — Documents (collapsible)
            ================================================================ */}
        <div className="mb-5">
          <button
            onClick={() => setDocsExpanded(!docsExpanded)}
            className="flex items-center gap-2 mb-2 cursor-pointer group"
          >
            {/* Chevron */}
            <span className="text-gray-500 text-xs transition-transform" style={{ transform: docsExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>
              ▸
            </span>

            {/* Document icon */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>

            <span className="text-[10px] font-semibold tracking-widest text-gray-500 uppercase group-hover:text-gray-300">
              Documents ({documents.length})
            </span>
          </button>

          {docsExpanded && documents.length > 0 && (
            <div className="flex flex-col gap-2 ml-5">
              {documents.map((doc) => {
                const docAgent = AGENT_META[doc.agent_id];
                return (
                  <div
                    key={doc.id}
                    onClick={() => onViewDocument(doc)}
                    className="
                      bg-[#0d0d14] border border-[#1e1e2e] rounded-lg p-3
                      cursor-pointer hover:border-gray-600 transition-colors
                    "
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {/* Document icon */}
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <span className="text-sm text-white font-medium">{doc.title}</span>
                      <span className="text-[10px] bg-[#1e1e2e] text-gray-500 px-1.5 py-0.5 rounded">
                        {doc.type}
                      </span>
                    </div>
                    {/* Content preview — first ~120 characters */}
                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                      {doc.content}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-gray-600">
                      {docAgent && <span>{docAgent.emoji} {docAgent.name}</span>}
                      <span>{timeAgo(doc.created_at)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {docsExpanded && documents.length === 0 && (
            <p className="text-xs text-gray-600 ml-5">No documents attached.</p>
          )}
        </div>

        {/* ================================================================
            SECTION 5 — Status / Priority / Due Date row
            ================================================================ */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {/* Status dropdown */}
          <div>
            <label className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-1">
              Status
            </label>
            <select
              value={task.status}
              onChange={(e) => {
                const newStatus = e.target.value as TaskStatus;
                // Use the assigned agent (or first agent) as the acting agent
                const agentId = task.assigned_to ?? agents[0]?.id ?? 'system';
                onTransition(task.id, newStatus, agentId);
              }}
              className="
                w-full bg-[#0d0d14] border border-[#1e1e2e] rounded-lg
                px-2 py-1.5 text-sm text-gray-300
                focus:outline-none focus:border-blue-500 cursor-pointer
              "
            >
              {/* Current status is always shown; also show valid transition targets */}
              {TASK_STATUSES.map((s) => {
                const allowed =
                  s === task.status || (VALID_TRANSITIONS[task.status] ?? []).includes(s);
                return (
                  <option key={s} value={s} disabled={!allowed}>
                    {STATUS_LABELS[s] ?? s}
                    {!allowed ? ' (blocked)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Priority dropdown */}
          <div>
            <label className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-1">
              Priority
            </label>
            <select
              value={task.priority}
              onChange={(e) =>
                onUpdateTask(task.id, { priority: e.target.value as Priority })
              }
              className="
                w-full bg-[#0d0d14] border border-[#1e1e2e] rounded-lg
                px-2 py-1.5 text-sm text-gray-300
                focus:outline-none focus:border-blue-500 cursor-pointer
              "
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          {/* Due date input */}
          <div>
            <label className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-1">
              Due Date
            </label>
            <input
              type="text"
              placeholder="dd/mm/yyyy"
              className="
                w-full bg-[#0d0d14] border border-[#1e1e2e] rounded-lg
                px-2 py-1.5 text-sm text-gray-300 placeholder-gray-600
                focus:outline-none focus:border-blue-500
              "
            />
          </div>
        </div>

        {/* ================================================================
            SECTION 6 — Assigned To
            ================================================================ */}
        <div className="mb-5">
          <span className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-2">
            Assigned To
          </span>
          <div className="flex flex-wrap gap-2">
            {agents.map((agent) => {
              const meta = AGENT_META[agent.id];
              const emoji = meta?.emoji ?? agent.name.charAt(0).toUpperCase();
              const displayName = meta?.name ?? agent.name;
              const isAssigned = task.assigned_to === agent.id;

              return (
                <button
                  key={agent.id}
                  onClick={() =>
                    onUpdateTask(task.id, { assigned_to: agent.id })
                  }
                  className={`
                    flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs
                    border cursor-pointer transition-colors
                    ${
                      isAssigned
                        ? 'bg-blue-500/20 border-blue-500 text-blue-300'
                        : 'bg-[#0d0d14] border-[#1e1e2e] text-gray-400 hover:border-gray-600'
                    }
                  `}
                >
                  <span>{emoji}</span>
                  <span>{displayName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ================================================================
            SECTION 7 — Comments
            ================================================================ */}
        <div className="mb-5">
          <span className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-2">
            Comments ({comments.length})
          </span>

          {/* Pagination controls */}
          {remaining > 0 && (
            <div className="flex items-center gap-3 mb-3 text-xs">
              <button
                onClick={() =>
                  setVisibleComments((v) => v + COMMENTS_PER_PAGE)
                }
                className="text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Show {Math.min(COMMENTS_PER_PAGE, remaining)} more ({remaining} remaining)
              </button>
              <button
                onClick={() => setVisibleComments(sortedComments.length)}
                className="text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Show all
              </button>
            </div>
          )}

          {/* Comment list */}
          <div className="flex flex-col gap-3">
            {shownComments.map((comment) => {
              const meta = AGENT_META[comment.agent_id];
              const emoji = meta?.emoji ?? '●';
              const name = meta?.name ?? comment.agent_id;

              return (
                <div
                  key={comment.id}
                  className="bg-[#0d0d14] border border-[#1e1e2e] rounded-lg p-3"
                >
                  {/* Header row: agent + timestamp + resolve button */}
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{emoji}</span>
                      <span className="text-xs font-semibold text-white">{name}</span>
                      <span className="text-[10px] text-gray-600">
                        {timeAgo(comment.created_at)}
                      </span>
                    </div>
                    <button className="text-[10px] text-gray-500 hover:text-gray-300 cursor-pointer">
                      Resolve
                    </button>
                  </div>

                  {/* Comment content */}
                  <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">
                    {comment.content}
                  </p>
                </div>
              );
            })}

            {comments.length === 0 && (
              <p className="text-xs text-gray-600">No comments yet.</p>
            )}
          </div>
        </div>

        {/* ================================================================
            SECTION 8 — Comment input bar
            ================================================================ */}
        <div className="flex items-end gap-2 pt-3 border-t border-[#1e1e2e]">
          <textarea
            ref={commentInputRef}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={handleCommentKeyDown}
            rows={1}
            placeholder="Add a comment... (Shift+Enter for new line)"
            className="
              flex-1 bg-[#0d0d14] border border-[#1e1e2e] rounded-lg
              px-3 py-2 text-sm text-gray-300 placeholder-gray-600
              resize-none focus:outline-none focus:border-blue-500
            "
          />

          {/* Send button — paper plane SVG */}
          <button
            onClick={submitComment}
            className="
              p-2 bg-blue-600 hover:bg-blue-500 rounded-lg
              text-white cursor-pointer transition-colors
            "
            title="Send comment"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>

          {/* Delete / trash button */}
          <button
            onClick={onClose}
            className="
              p-2 bg-red-600/20 hover:bg-red-600/40 rounded-lg
              text-red-400 cursor-pointer transition-colors
            "
            title="Close / delete"
          >
            <svg
              width="16"
              height="16"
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
    </div>
  );
}
