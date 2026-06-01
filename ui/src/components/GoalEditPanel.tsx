import { useState } from 'react';
import type { Goal } from '../types';

// ---------------------------------------------------------------------------
// GoalEditPanel — Slide-in panel from the right for creating / editing a goal.
//
// When `goal` is null we're in "create" mode; otherwise we're editing an
// existing goal. The form has fields for Name, Description, and a Status
// toggle (Active / Paused / Completed). A backdrop dims the rest of the page.
// ---------------------------------------------------------------------------

interface GoalEditPanelProps {
  /** The goal to edit, or null to create a new one */
  goal: Goal | null;
  /** Called when the user saves. id is null for new goals. */
  onSave: (
    id: number | null,
    data: { title: string; description: string; status?: string },
  ) => void;
  onClose: () => void;
}

/** The three possible goal statuses */
type GoalStatusValue = 'active' | 'paused' | 'completed';
const STATUS_OPTIONS: { value: GoalStatusValue; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
];

export default function GoalEditPanel({
  goal,
  onSave,
  onClose,
}: GoalEditPanelProps) {
  const isEditing = goal !== null;

  // ── Local form state ────────────────────────────────────────────────────
  const [title, setTitle] = useState(goal?.title ?? '');
  const [description, setDescription] = useState(goal?.description ?? '');
  const [status, setStatus] = useState(goal?.status ?? 'active');

  function handleSave() {
    onSave(goal?.id ?? null, { title, description, status });
  }

  return (
    <>
      {/* ── Backdrop ─────────────────────────────────────────────────── */}
      <div
        className="fixed inset-0 z-50 bg-black/50"
        onClick={onClose}
      />

      {/* ── Slide-in panel ───────────────────────────────────────────── */}
      <div
        className="
          fixed right-0 top-0 h-full w-96 z-50
          bg-[#111118] border-l border-[#1e1e2e]
          flex flex-col
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ───────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1e1e2e]">
          <div>
            <h3 className="text-base font-bold text-white">
              {isEditing ? 'Edit Goal' : 'Create Goal'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {isEditing ? 'Update goal details' : 'Create a new goal'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white text-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* ── Form body ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
          {/* Name field */}
          <div>
            <label className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-1.5">
              Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Goal title"
              className="
                w-full bg-[#0d0d14] border border-[#1e1e2e] rounded-lg
                px-3 py-2 text-sm text-gray-300 placeholder-gray-600
                focus:outline-none focus:border-blue-500
              "
            />
          </div>

          {/* Description field */}
          <div>
            <label className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-1.5">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe this goal..."
              rows={6}
              className="
                w-full bg-[#0d0d14] border border-[#1e1e2e] rounded-lg
                px-3 py-2 text-sm text-gray-300 placeholder-gray-600
                resize-y focus:outline-none focus:border-blue-500
              "
            />
          </div>

          {/* Status toggle buttons */}
          <div>
            <label className="block text-[10px] font-semibold tracking-widest text-gray-500 uppercase mb-1.5">
              Status
            </label>
            <div className="flex gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={`
                    flex-1 text-xs py-2 rounded-lg border cursor-pointer transition-colors
                    ${
                      status === opt.value
                        ? 'bg-blue-600/30 border-blue-500 text-blue-300'
                        : 'bg-[#0d0d14] border-[#1e1e2e] text-gray-500 hover:border-gray-600'
                    }
                  `}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Footer buttons ───────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-5 py-4 border-t border-[#1e1e2e]">
          <button
            onClick={handleSave}
            className="
              flex-1 py-2 rounded-lg text-sm font-semibold
              bg-blue-600 hover:bg-blue-500 text-white
              cursor-pointer transition-colors
            "
          >
            {isEditing ? 'Update Goal' : 'Create Goal'}
          </button>
          <button
            onClick={onClose}
            className="
              flex-1 py-2 rounded-lg text-sm font-semibold
              bg-[#1e1e2e] hover:bg-[#2a2a3a] text-gray-400
              cursor-pointer transition-colors
            "
          >
            Cancel
          </button>
        </div>
      </div>
    </>
  );
}
