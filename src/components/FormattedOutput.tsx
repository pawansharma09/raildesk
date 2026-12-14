import { Fragment } from 'react';

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-navy-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const inlineCodeParts = part.split(/(`[^`]+`)/g);
    return (
      <Fragment key={idx}>
        {inlineCodeParts.map((sub, subIdx) => {
          if (sub.startsWith('`') && sub.endsWith('`') && sub.length > 2) {
            return (
              <code
                key={subIdx}
                className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[14px] font-mono text-navy-900 dark:text-amber-200"
              >
                {sub.slice(1, -1)}
              </code>
            );
          }
          return <Fragment key={subIdx}>{sub}</Fragment>;
        })}
      </Fragment>
    );
  });
}

export function FormattedOutput({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: Array<
    | { type: 'code'; content: string }
    | { type: 'heading'; content: string }
    | { type: 'bullet'; content: string }
    | { type: 'paragraph'; content: string }
    | { type: 'spacer' }
  > = [];

  let inCodeBlock = false;
  let codeLines: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        blocks.push({ type: 'code', content: codeLines.join('\n') });
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      blocks.push({ type: 'spacer' });
      continue;
    }

    if (/^#{1,4}\s+/.test(trimmed)) {
      blocks.push({ type: 'heading', content: trimmed.replace(/^#{1,4}\s+/, '') });
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      blocks.push({ type: 'bullet', content: trimmed.replace(/^[-*•]\s+/, '') });
      continue;
    }

    blocks.push({ type: 'paragraph', content: rawLine });
  }

  if (codeLines.length > 0) {
    blocks.push({ type: 'code', content: codeLines.join('\n') });
  }

  return (
    <div className={`space-y-1.5 text-[15.5px] leading-relaxed ${className}`}>
      {blocks.map((block, index) => {
        if (block.type === 'spacer') {
          return <div key={index} className="h-2" />;
        }
        if (block.type === 'code') {
          return (
            <pre
              key={index}
              className="my-2 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 px-3.5 py-2.5 text-[14px] font-mono text-navy-900 dark:text-amber-200"
            >
              {block.content}
            </pre>
          );
        }
        if (block.type === 'heading') {
          return (
            <h3
              key={index}
              className="pt-2 text-base font-bold text-navy-900 dark:text-slate-100"
            >
              {renderInlineBold(block.content)}
            </h3>
          );
        }
        if (block.type === 'bullet') {
          return (
            <div key={index} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
              <span>{renderInlineBold(block.content)}</span>
            </div>
          );
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {renderInlineBold(block.content)}
          </p>
        );
      })}
    </div>
  );
}
