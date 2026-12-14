import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: string;
  tips?: string[];
  badge?: ReactNode;
}

export function PageHeader({ title, description, tips = [], badge }: PageHeaderProps) {
  const [tipsOpen, setTipsOpen] = useState(false);

  return (
    <header className="mb-6 border-b border-slate-200 dark:border-slate-800 pb-5 no-print">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-slate-100">
              {title}
            </h1>
            {badge}
          </div>
          <p className="mt-1.5 text-[15.5px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {description}
          </p>
        </div>

        {tips.length > 0 && (
          <button
            type="button"
            onClick={() => setTipsOpen((prev) => !prev)}
            aria-expanded={tipsOpen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-medium text-navy-900 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>How to use</span>
            {tipsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        )}
      </div>

      {tipsOpen && tips.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-[15px] text-slate-700 dark:text-slate-200">
          <ul className="list-disc pl-5 space-y-1">
            {tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
