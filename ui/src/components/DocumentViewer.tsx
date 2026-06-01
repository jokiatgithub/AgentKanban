import { useState } from 'react';
import Markdown from 'react-markdown';
import type { Document } from '../types';
import { AGENT_META } from '../lib/constants';
import { timeAgo, truncate } from '../lib/helpers';

// ---------------------------------------------------------------------------
// DocumentViewer — Full-screen overlay that shows a document's content.
//
// The header bar displays the document title, agent info, type badges, and
// toggle/copy/close controls. The main area renders the document content
// either as formatted Markdown or as raw monospace text.
// ---------------------------------------------------------------------------

interface DocumentViewerProps {
  document: Document;
  onClose: () => void;
}

export default function DocumentViewer({
  document: doc,
  onClose,
}: DocumentViewerProps) {
  // Toggle between rendered Markdown and raw text
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');
  const [copied, setCopied] = useState(false);

  const agentMeta = AGENT_META[doc.agent_id];

  /** Copy the raw content to the clipboard */
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(doc.content);
      setCopied(true);
      // Reset the "Copied!" feedback after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may not be available in all contexts
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-[#0a0a0f]">
      {/* ================================================================
          Header bar
          ================================================================ */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#111118] border-b border-[#1e1e2e] shrink-0">
        {/* Document icon */}
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>

        {/* Title (truncated) */}
        <span className="text-sm font-semibold text-white truncate max-w-[260px]">
          {truncate(doc.title, 40)}
        </span>

        {/* Agent emoji + name */}
        {agentMeta && (
          <span className="text-xs text-gray-400 shrink-0">
            {agentMeta.emoji} {agentMeta.name}
          </span>
        )}

        {/* Type badge */}
        <span className="text-[10px] bg-[#1e1e2e] text-gray-400 px-1.5 py-0.5 rounded shrink-0">
          {doc.type}
        </span>

        {/* Timestamp */}
        <span className="text-[10px] text-gray-600 shrink-0">
          {timeAgo(doc.created_at)}
        </span>

        {/* ── Spacer pushes controls to the right ───────────── */}
        <div className="flex-1" />

        {/* View mode toggle */}
        <button
          onClick={() =>
            setViewMode(viewMode === 'formatted' ? 'raw' : 'formatted')
          }
          className="
            text-xs px-3 py-1 rounded-lg border border-[#1e1e2e]
            text-gray-400 hover:text-white hover:border-gray-600
            cursor-pointer transition-colors shrink-0
          "
        >
          {viewMode === 'formatted' ? '<> Raw' : 'Formatted'}
        </button>

        {/* Copy button */}
        <button
          onClick={handleCopy}
          className="
            text-xs px-3 py-1 rounded-lg border border-[#1e1e2e]
            text-gray-400 hover:text-white hover:border-gray-600
            cursor-pointer transition-colors shrink-0
          "
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>

        {/* Close button */}
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-white text-lg cursor-pointer shrink-0 ml-1"
        >
          ✕
        </button>
      </div>

      {/* ================================================================
          Content area
          ================================================================ */}
      <div className="flex-1 overflow-y-auto px-6 py-6 md:px-16 md:py-10">
        {viewMode === 'formatted' ? (
          /* ── Markdown-rendered view ────────────────────────────── */
          <div className="prose-dark max-w-3xl mx-auto">
            <Markdown
              components={{
                // Custom renderers for nice dark-themed typography
                h1: ({ children }) => (
                  <h1 className="text-2xl font-bold text-white mt-6 mb-3 pb-2 border-b border-[#1e1e2e]">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-xl font-bold text-white mt-5 mb-2">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-lg font-semibold text-white mt-4 mb-2">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="text-sm text-gray-300 leading-relaxed mb-3">
                    {children}
                  </p>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-white">{children}</strong>
                ),
                em: ({ children }) => (
                  <em className="italic text-gray-400">{children}</em>
                ),
                a: ({ href, children }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 underline"
                  >
                    {children}
                  </a>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-2 border-blue-500 pl-4 my-3 text-gray-400 italic">
                    {children}
                  </blockquote>
                ),
                hr: () => <hr className="border-[#1e1e2e] my-6" />,
                code: ({ children, className }) => {
                  // Detect code blocks (has language class) vs inline code
                  const isBlock = className?.startsWith('language-');
                  if (isBlock) {
                    return (
                      <code className="block bg-[#0d0d14] rounded-lg p-4 text-xs text-gray-300 overflow-x-auto my-3 font-mono whitespace-pre">
                        {children}
                      </code>
                    );
                  }
                  return (
                    <code className="bg-[#1e1e2e] text-pink-400 px-1 py-0.5 rounded text-xs font-mono">
                      {children}
                    </code>
                  );
                },
                pre: ({ children }) => (
                  <pre className="bg-[#0d0d14] rounded-lg p-4 overflow-x-auto my-3">
                    {children}
                  </pre>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc list-inside text-sm text-gray-300 mb-3 space-y-1">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside text-sm text-gray-300 mb-3 space-y-1">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="text-sm text-gray-300">{children}</li>
                ),
              }}
            >
              {doc.content}
            </Markdown>
          </div>
        ) : (
          /* ── Raw text view ──────────────────────────────────────── */
          <pre className="max-w-3xl mx-auto text-sm text-gray-300 font-mono whitespace-pre-wrap leading-relaxed">
            {doc.content}
          </pre>
        )}
      </div>
    </div>
  );
}
