import React from 'react';

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'div',
  'code',
]);

/**
 * Strips all disallowed elements, scripts, styles, and attributes from HTML strings
 * using the browser's DOMParser so only clean formatting markup remains.
 */
export function sanitizeRichHtml(raw: string): string {
  if (!raw) return '';
  if (typeof DOMParser === 'undefined') {
    return raw.replace(/<[^>]*>/g, '');
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${raw}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const serialize = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtmlText(node.textContent ?? '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed') {
      return '';
    }
    const children = Array.from(el.childNodes).map(serialize).join('');
    if (!ALLOWED_TAGS.has(tag)) {
      return children;
    }
    if (tag === 'br') return '<br />';
    // Normalize div wrappers to p if simple
    const outTag = tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag;
    return `<${outTag}>${children}</${outTag}>`;
  };

  return Array.from(root.childNodes).map(serialize).join('');
}

export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripHtmlToPlainText(raw: string): string {
  if (!raw) return '';
  if (typeof DOMParser === 'undefined') return raw.replace(/<[^>]+>/g, ' ').trim();
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function htmlToMarkdown(raw: string): string {
  if (!raw) return '';
  if (typeof DOMParser === 'undefined') return stripHtmlToPlainText(raw);
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${raw}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const inner = Array.from(el.childNodes).map(walk).join('');

    switch (tag) {
      case 'h3':
        return `\n### ${inner.trim()}\n\n`;
      case 'h4':
        return `\n#### ${inner.trim()}\n\n`;
      case 'p':
      case 'div':
        return `${inner.trim()}\n\n`;
      case 'br':
        return '\n';
      case 'strong':
      case 'b':
        return `**${inner}**`;
      case 'em':
      case 'i':
        return `*${inner}*`;
      case 'blockquote':
        return `> ${inner.trim()}\n\n`;
      case 'ul':
        return `${Array.from(el.children)
          .map((li) => `- ${Array.from(li.childNodes).map(walk).join('').trim()}`)
          .join('\n')}\n\n`;
      case 'ol':
        return `${Array.from(el.children)
          .map((li, idx) => `${idx + 1}. ${Array.from(li.childNodes).map(walk).join('').trim()}`)
          .join('\n')}\n\n`;
      default:
        return inner;
    }
  };

  return Array.from(root.childNodes).map(walk).join('').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Safely renders sanitized rich HTML directly into React elements (zero dangerouslySetInnerHTML).
 */
export function SafeRichHtml({ html, className = '' }: { html: string; className?: string }) {
  if (!html) return null;
  if (typeof DOMParser === 'undefined') {
    return <div className={className}>{stripHtmlToPlainText(html)}</div>;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${sanitizeRichHtml(html)}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return null;

  const toReactNode = (node: Node, key: string): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const children = Array.from(el.childNodes).map((child, idx) =>
      toReactNode(child, `${key}-${idx}`)
    );

    switch (tag) {
      case 'p':
        return <p key={key} className="mb-2.5 last:mb-0 leading-relaxed">{children}</p>;
      case 'br':
        return <br key={key} />;
      case 'strong':
      case 'b':
        return <strong key={key} className="font-semibold text-slate-900">{children}</strong>;
      case 'em':
      case 'i':
        return <em key={key} className="italic">{children}</em>;
      case 'u':
        return <u key={key} className="underline">{children}</u>;
      case 'h3':
        return <h3 key={key} className="mt-3 mb-1.5 font-display text-[15px] font-semibold text-slate-900">{children}</h3>;
      case 'h4':
        return <h4 key={key} className="mt-2.5 mb-1 font-display text-[14px] font-semibold text-slate-900">{children}</h4>;
      case 'ul':
        return <ul key={key} className="mb-2.5 list-disc pl-5 space-y-1 leading-relaxed">{children}</ul>;
      case 'ol':
        return <ol key={key} className="mb-2.5 list-decimal pl-5 space-y-1 leading-relaxed">{children}</ol>;
      case 'li':
        return <li key={key}>{children}</li>;
      case 'blockquote':
        return (
          <blockquote
            key={key}
            className="my-2.5 rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-slate-700 italic"
          >
            {children}
          </blockquote>
        );
      case 'code':
        return (
          <code
            key={key}
            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-900"
          >
            {children}
          </code>
        );
      default:
        return <React.Fragment key={key}>{children}</React.Fragment>;
    }
  };

  return (
    <div className={`text-[13.5px] text-slate-700 ${className}`}>
      {Array.from(root.childNodes).map((child, idx) => toReactNode(child, `n-${idx}`))}
    </div>
  );
}
