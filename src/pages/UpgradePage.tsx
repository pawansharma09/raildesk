import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ProComparisonAndActivation } from '../components/ProUpgradeBlocks';
import { useRailDesk } from '../context/RailDeskContext';

export function UpgradePage() {
  const { isPro, dailyRemaining, dailyLimit } = useRailDesk();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Plans & Pro Access"
        description="View your daily AI Assistant allowance, compare Free and Pro features, or enter your personal Pro Access Code."
        tips={[
          'Free Plan resets to 10 AI Assistant uses every midnight automatically.',
          'To unlock unlimited daily uses, email boychoclate2003@gmail.com to request a Pro Access Code, then enter it below.',
        ]}
      />

      {/* Current Status Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                isPro
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                  : 'bg-navy-50 dark:bg-navy-800 text-navy-900 dark:text-amber-300'
              }`}
            >
              {isPro ? <ShieldCheck className="w-6 h-6" /> : <Clock className="w-6 h-6" />}
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-slate-100">
                {isPro
                  ? 'Pro Plan Active — Unlimited Daily AI Uses'
                  : `Free Plan Active — ${dailyRemaining} of ${dailyLimit} Daily Uses Remaining`}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {isPro
                  ? 'Your Pro Access Code is saved on this browser for unlimited office drafting, circular summaries, translations, and chat.'
                  : 'Every Noting draft, Circular summary, Rajbhasha translation, or Chat reply uses 1 credit. Resets automatically at midnight.'}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 dark:bg-slate-800 px-3.5 py-2 text-sm font-medium text-navy-900 dark:text-slate-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Calculators &amp; Word (.doc) Export: Always Free</span>
          </div>
        </div>
      </section>

      <ProComparisonAndActivation />
    </div>
  );
}
