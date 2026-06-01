export const AGENT_META: Record<string, { name: string; role: string; emoji: string; color: string }> = {
  jon: { name: 'Jon Snow', role: 'Boss', emoji: '🐺', color: '#6B7280' },
  tyrion: { name: 'Tyrion Lannister', role: 'Content Writer', emoji: '🦁', color: '#D97706' },
  varys: { name: 'Lord Varys', role: 'Researcher', emoji: '🕷️', color: '#7C3AED' },
  daenerys: { name: 'Daenerys Targaryen', role: 'Strategist', emoji: '🐉', color: '#DC2626' },
  arya: { name: 'Arya Stark', role: 'Executor', emoji: '🗡️', color: '#059669' },
  sansa: { name: 'Sansa Stark', role: 'Designer', emoji: '👑', color: '#EC4899' },
  sandor: { name: 'Sandor Clegane', role: "Devil's Advocate", emoji: '🔥', color: '#92400E' },
};

// Status dot colors for kanban columns
export const STATUS_COLORS: Record<string, string> = {
  backlog: '#6B7280',     // gray
  todo: '#22C55E',        // green
  in_progress: '#EAB308', // yellow
  peer_review: '#EC4899', // pink
  review: '#F97316',      // orange
  approved: '#22C55E',    // green
  done: '#22C55E',        // green
};

// Priority badge colors
export const PRIORITY_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  low: { bg: '#1e3a5f', text: '#60a5fa', label: 'L' },
  medium: { bg: '#422006', text: '#fbbf24', label: 'M' },
  high: { bg: '#450a0a', text: '#f87171', label: 'H' },
  urgent: { bg: '#450a0a', text: '#ef4444', label: '!' },
};

// Human-readable status labels
export const STATUS_LABELS: Record<string, string> = {
  backlog: 'Backlog',
  todo: 'To Do',
  in_progress: 'In Progress',
  peer_review: 'Peer Review',
  review: 'Review',
  approved: 'Approved',
  done: 'Done',
};
