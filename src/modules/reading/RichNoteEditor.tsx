import React, { useRef, useState } from 'react';
import { Bold, Eye, Heading2, Highlighter, Italic, List, Pencil, Quote } from 'lucide-react';

/**
 * Safely renders rich text notes supporting:
 * - # Heading lines
 * - > Quote lines
 * - - Bullet list items
 * - **bold**, *italic*, ==highlight== inline formatting
 * Uses pure React nodes (never innerHTML) for full XSS safety.
 */
function renderInlineSegments(line: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|==[^=]+==|\*[^*]+\*)/g;
  const parts = line.split(tokenRegex);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}_${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <span key={key} className="underline decoration-[var(--border-strong)] underline-offset-2 text-[var(--text-primary)] tracking-[0.01em]">
          {part.slice(2, -2)}
        </span>
      );
    }
    if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
      return (
        <mark
          key={key}
          className="bg-[var(--accent-soft)] text-[var(--text-primary)] px-1"
        >
          {part.slice(2, -2)}
        </mark>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic text-[var(--text-primary)]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export function RichNoteRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (idxKey: number) => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul_${idxKey}`} className="list-disc pl-5 space-y-1 text-lg text-[var(--text-secondary)]">
        {bulletBuffer.map((item, i) => (
          <li key={`li_${idxKey}_${i}`} className="leading-snug">
            {renderInlineSegments(item, `li_${idxKey}_${i}`)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      bulletBuffer.push(trimmed.slice(2));
      return;
    }
    flushBullets(index);

    if (!trimmed) {
      blocks.push(<div key={`sp_${index}`} className="h-1.5" />);
      return;
    }

    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h4
          key={`h_${index}`}
          className="text-xl text-[var(--text-primary)] pt-1 border-b border-[var(--border-hairline)] pb-0.5"
        >
          {renderInlineSegments(trimmed.slice(2), `h_${index}`)}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`q_${index}`}
          className="px-3.5 py-2 border border-[var(--border-rule)] bg-[var(--bg-subtle)] italic text-lg text-[var(--text-primary)] leading-snug"
        >
          “{renderInlineSegments(trimmed.slice(2), `q_${index}`)}”
        </blockquote>
      );
      return;
    }

    blocks.push(
      <p key={`p_${index}`} className="text-lg text-[var(--text-secondary)] leading-snug">
        {renderInlineSegments(rawLine, `p_${index}`)}
      </p>
    );
  });

  flushBullets(lines.length);

  return <div className="space-y-1.5">{blocks}</div>;
}

interface RichNoteEditorProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}

export function RichNoteEditor({
  value,
  onChange,
  placeholder = 'Write your note, summary, or reflection...',
}: RichNoteEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [previewMode, setPreviewMode] = useState(false);

  const applyWrap = (prefix: string, suffix: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${prefix}${fallbackText}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallbackText;
    const next = `${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const applyLinePrefix = (prefix: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value ? `${value}\n` : ''}${prefix}${fallbackText}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallbackText;
    const needsNewline = start > 0 && value[start - 1] !== '\n';
    const insertion = `${needsNewline ? '\n' : ''}${prefix}${selected}`;
    const next = `${value.slice(0, start)}${insertion}${value.slice(end)}`;
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + insertion.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  return (
    <div className="border border-[var(--border-strong)] bg-[var(--bg-surface)]">
      {/* Rich Text Formatting Toolbar */}
      <div className="px-2 py-1.5 border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1" role="toolbar" aria-label="Note formatting">
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              applyWrap('**', '**', 'emphasized text');
            }}
            title="Bold / Emphasis"
            aria-label="Bold"
            className="min-h-[32px] min-w-[32px] px-2 flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              applyWrap('*', '*', 'italic text');
            }}
            title="Italic"
            aria-label="Italic"
            className="min-h-[32px] min-w-[32px] px-2 flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              applyWrap('==', '==', 'key insight');
            }}
            title="Highlight"
            aria-label="Highlight"
            className="min-h-[32px] min-w-[32px] px-2 flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            <Highlighter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              applyLinePrefix('# ', 'Section heading');
            }}
            title="Heading"
            aria-label="Heading"
            className="min-h-[32px] min-w-[32px] px-2 flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              applyLinePrefix('- ', 'Key takeaway');
            }}
            title="Bullet list"
            aria-label="Bullet list"
            className="min-h-[32px] min-w-[32px] px-2 flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              applyLinePrefix('> ', 'Notable passage');
            }}
            title="Callout quote"
            aria-label="Quote block"
            className="min-h-[32px] min-w-[32px] px-2 flex items-center justify-center border border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--invert-bg)] hover:text-[var(--invert-fg)] cursor-pointer interactive-transition"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPreviewMode((v) => !v)}
          className={`min-h-[32px] px-2.5 text-sm inline-flex items-center gap-1.5 border cursor-pointer interactive-transition ${
            previewMode
              ? 'bg-[var(--invert-bg)] text-[var(--invert-fg)] border-[var(--border-strong)]'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-rule)] hover:text-[var(--text-primary)]'
          }`}
        >
          {previewMode ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{previewMode ? 'Edit' : 'Preview'}</span>
        </button>
      </div>

      {previewMode ? (
        <div className="p-3.5 min-h-[140px]">
          {value.trim() ? (
            <RichNoteRenderer content={value} />
          ) : (
            <p className="text-base text-[var(--text-muted)]">Nothing to preview yet.</p>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={5}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-3.5 bg-transparent text-lg text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none resize-y leading-snug"
        />
      )}
    </div>
  );
}
