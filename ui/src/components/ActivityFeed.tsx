import { useState } from 'react';
import type { ActivityLog, Agent } from '../types';
import { AGENT_META } from '../lib/constants';
import { timeAgo, truncate } from '../lib/helpers';

// ---------------------------------------------------------------------------
// ActivityFeed — Collapsible center/right panel that shows a scrollable log
// of everything agents have done (task transitions, comments, approvals, etc.)
// ---------------------------------------------------------------------------

interface ActivityFeedProps {
  activities: ActivityLog[];
  agents: Agent[];
  collapsed: boolean;
  currentTime: number;
  onToggleCollapse: () => void;
}

/**
 * Build a human-readable description for an activity entry.
 * We parse the `details` JSON string when available to pull out
 * extra info like task titles, old/new statuses, etc.
 */
function formatAction(activity: ActivityLog): string {
  // Safely parse the details JSON
  let details: Record<string, unknown> = {};
  if (activity.details) {
    try {
      details = JSON.parse(activity.details);
    } catch {
      // If parsing fails we just use the raw action string
    }
  }

  const title = (details.title as string) ?? (details.task_title as string) ?? '';

  switch (activity.action) {
    case 'task_created':
      return title ? `Created task: ${title}` : 'Created a new task';

    case 'task_transitioned': {
      const from = (details.from_status as string) ?? (details.old_status as string) ?? '?';
      const to = (details.to_status as string) ?? (details.new_status as string) ?? '?';
      return `Moved task from ${from} to ${to}`;
    }

    case 'comment_created':
      return 'Posted comment on task';

    case 'peer_approved':
      return 'Peer approved task';

    case 'heartbeat_triggered':
      return 'Heartbeat check';

    case 'status_changed': {
      const newStatus = (details.status as string) ?? (details.new_status as string) ?? '?';
      return `Status changed to ${newStatus}`;
    }

    default:
      // Fall through — show the raw action value
      return activity.action;
  }
}

export default function ActivityFeed({
  activities,
  collapsed,
  currentTime,
  onToggleCollapse,
}: ActivityFeedProps) {
  // ── Collapsed state: narrow strip with toggle ─────────────────────────
  if (collapsed) {
    return (
      <div className="flex flex-col items-center py-4 px-1 bg-[#0d0d14] border-r border-[#1e1e2e] w-10 shrink-0">
        <button
          onClick={onToggleCollapse}
          className="text-gray-400 hover:text-white text-lg cursor-pointer"
          title="Expand activity feed"
        >
          ›
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-80 shrink-0 bg-[#0d0d14] border-l border-[#1e1e2e] overflow-hidden">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 px-3 py-3 border-b border-[#1e1e2e]">
        <button
          onClick={onToggleCollapse}
          className="text-gray-400 hover:text-white text-sm cursor-pointer"
          title="Collapse activity feed"
        >
          ‹
        </button>

        <span className="text-xs font-semibold tracking-widest text-gray-400 uppercase">
          Activity
        </span>

        <span className="text-[10px] bg-[#1e1e2e] text-gray-400 px-1.5 py-0.5 rounded-full">
          {activities.length}
        </span>
      </div>

      {/* ── Scrollable list of entries ──────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {activities.map((activity) => (
          <ActivityEntry key={activity.id} activity={activity} currentTime={currentTime} />
        ))}

        {activities.length === 0 && (
          <div className="text-center text-gray-600 text-xs py-6">
            No activity yet.
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-component for a single activity entry
// ---------------------------------------------------------------------------

function ActivityEntry({
  activity,
  currentTime,
}: {
  activity: ActivityLog;
  currentTime: number;
}) {
  const [expanded, setExpanded] = useState(false);

  // Look up agent display info
  const meta = activity.agent_id ? AGENT_META[activity.agent_id] : null;
  const emoji = meta?.emoji ?? '●';
  const agentName = meta?.name ?? activity.agent_id ?? 'System';

  const actionText = formatAction(activity);
  const isLong = actionText.length > 80;
  const isFresh = currentTime > 0
    && currentTime - new Date(activity.created_at).getTime() < 5 * 60 * 1000;

  return (
    <div className="flex gap-2 px-3 py-2.5 border-b border-[#1e1e2e]/50 hover:bg-[#111118] transition-colors">
      {/* Agent emoji */}
      <span className="text-base shrink-0 mt-0.5">{emoji}</span>

      <div className="flex-1 min-w-0">
        {/* Agent name + action */}
        <div className="text-xs leading-relaxed">
          <span className="font-semibold text-white">{agentName}</span>{' '}
          <span className="text-gray-400">
            {/* Show truncated or full text based on expansion */}
            {isLong && !expanded ? truncate(actionText, 80) : actionText}
          </span>
          {/* "more >" toggle for long actions */}
          {isLong && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-blue-400 hover:text-blue-300 ml-1 cursor-pointer"
            >
              {expanded ? 'less' : 'more >'}
            </button>
          )}
        </div>

        {/* Timestamp */}
        <div className="text-[10px] text-gray-600 mt-0.5">
          {timeAgo(activity.created_at)}
        </div>
      </div>

      {/* Status dot — green if recent, gray otherwise */}
      <span
        className="inline-block w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
        style={{
          backgroundColor: isFresh ? '#22c55e' : '#4b5563',
        }}
      />
    </div>
  );
}
