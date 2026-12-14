import { Clock, X } from 'lucide-react';
import { useRailDesk } from '../context/RailDeskContext';
import { ProComparisonAndActivation } from './ProUpgradeBlocks';

export function DailyLimitModal() {
  const { limitModalOpen, closeLimitModal, dailyLimit } = useRailDesk();

  if (!limitModalOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-limit-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <button
          type="button"
          onClick={closeLimitModal}
          aria-label="Close upgrade dialog"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pr-8 mb-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 dark:bg-amber-900/50 px-3 py-1 text-xs font-semibold text-amber-800 dark:text-amber-200 mb-2">
            <Clock className="w-3.5 h-3.5" />
            <span>Free Plan Daily Allowance Completed</span>
          </div>
          <h2
            id="daily-limit-modal-title"
            className="text-xl font-bold text-navy-900 dark:text-slate-100"
          >
            You have used all {dailyLimit} Free AI Assistant uses for today
          </h2>
          <p className="mt-1 text-[15px] text-slate-600 dark:text-slate-300">
            Your Free allowance resets automatically at midnight. All Pay, HRA, and Leave
            Calculators remain 100% free and unlimited anytime.
          </p>
        </div>

        <ProComparisonAndActivation compact onActivated={closeLimitModal} />
      </div>
    </div>
  );
}
