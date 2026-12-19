import { useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading3,
  Quote,
  RemoveFormatting,
} from 'lucide-react';
import { sanitizeRichHtml, stripHtmlToPlainText } from '../utils/safeHtml';

interface RichTextEditorProps {
  label: string;
  description?: string;
  value: string;
  onChange: (html: string) => void;
  minHeightClass?: string;
}

const TOOLBAR_ACTIONS = [
  { cmd: 'bold', label: 'Tebal', icon: Bold },
  { cmd: 'italic', label: 'Miring', icon: Italic },
  { cmd: 'underline', label: 'Garis bawah', icon: Underline },
  { cmd: 'formatBlock:h4', label: 'Subjudul', icon: Heading3 },
  { cmd: 'insertUnorderedList', label: 'Daftar poin', icon: List },
  { cmd: 'insertOrderedList', label: 'Daftar bernomor', icon: ListOrdered },
  { cmd: 'formatBlock:blockquote', label: 'Kutipan', icon: Quote },
  { cmd: 'removeFormat', label: 'Bersihkan format', icon: RemoveFormatting },
] as const;

export function RichTextEditor({
  label,
  description,
  value,
  onChange,
  minHeightClass = 'min-h-[120px]',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastExternalValue = useRef<string>(value);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    // Only replace DOM content when updated externally (e.g., revision restore / new doc)
    if (value !== lastExternalValue.current) {
      el.innerHTML = sanitizeRichHtml(value);
      lastExternalValue.current = value;
    }
  }, [value]);

  // Initial population on mount
  useEffect(() => {
    const el = editorRef.current;
    if (el) {
      el.innerHTML = sanitizeRichHtml(value);
      lastExternalValue.current = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const clean = sanitizeRichHtml(el.innerHTML);
    lastExternalValue.current = clean;
    onChange(clean);
  };

  const applyCommand = (rawCmd: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    if (rawCmd.includes(':')) {
      const [cmd, arg] = rawCmd.split(':');
      document.execCommand(cmd, false, arg);
    } else {
      document.execCommand(rawCmd, false);
    }
    emitChange();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    if (html) {
      const clean = sanitizeRichHtml(html);
      document.execCommand('insertHTML', false, clean);
    } else if (text) {
      document.execCommand('insertText', false, text);
    }
    emitChange();
  };

  const wordCount = stripHtmlToPlainText(value)
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <label className="font-display text-[13.5px] font-semibold text-slate-900">
            {label}
          </label>
          {description && (
            <p className="text-[12px] text-slate-500">{description}</p>
          )}
        </div>
        <span className="text-[11px] text-slate-400 font-mono tabular-nums">
          {wordCount} kata
        </span>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 transition-colors">
        <div
          role="toolbar"
          aria-label={`Pemformatan ${label}`}
          className="flex flex-wrap items-center gap-0.5 border-b border-slate-100 bg-slate-50/90 px-2 py-1.5"
        >
          {TOOLBAR_ACTIONS.map(({ cmd, label: title, icon: Icon }) => (
            <button
              key={cmd}
              type="button"
              title={title}
              aria-label={title}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyCommand(cmd)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-slate-900 hover:shadow-xs transition-colors"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={emitChange}
          onBlur={emitChange}
          onPaste={handlePaste}
          className={`${minHeightClass} px-3.5 py-3 text-[13.5px] leading-relaxed text-slate-800 outline-none [&_h4]:font-display [&_h4]:font-semibold [&_h4]:text-slate-900 [&_h4]:mt-2 [&_h4]:mb-1 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_blockquote]:my-2 [&_blockquote]:rounded-md [&_blockquote]:bg-slate-50 [&_blockquote]:border [&_blockquote]:border-slate-200 [&_blockquote]:px-3 [&_blockquote]:py-2 [&_blockquote]:italic [&_strong]:font-semibold [&_strong]:text-slate-900`}
        />
      </div>
    </div>
  );
}
