import { useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useRailDesk } from '../context/RailDeskContext';
import { copyToClipboard } from '../lib/exporters';

const CONTACT_EMAIL = 'boychoclate2003@gmail.com';
const MAILTO_URL =
  'mailto:boychoclate2003@gmail.com?subject=RailDesk%20Pro%20Access%20Code%20Request&body=Hello%2C%20I%20would%20like%20to%20request%20a%20Pro%20Access%20Code%20for%20RailDesk.';

interface ProComparisonAndActivationProps {
  compact?: boolean;
  onActivated?: () => void;
}

export function ProComparisonAndActivation({
  compact = false,
  onActivated,
}: ProComparisonAndActivationProps) {
  const { isPro, proCode, activatePro, deactivatePro } = useRailDesk();
  const [codeInput, setCodeInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [emailCopied, setEmailCopied] = useState(false);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(CONTACT_EMAIL);
    if (ok) {
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2200);
    }
  };

  const handleActivate = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await activatePro(codeInput);
      if (res.valid) {
        setFeedback({ type: 'success', text: res.message });
        setCodeInput('');
        if (onActivated) {
          onActivated();
        }
      } else {
        setFeedback({ type: 'error', text: res.message });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to verify the Pro Access Code right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Side-by-side Free vs Pro Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-navy-900 dark:text-slate-100">Free Plan</h3>
            <span className="rounded-full bg-slate-200 dark:bg-slate-700 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {isPro ? 'Standard' : 'Current Plan'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Active automatically with no account or sign-in needed.
          </p>
          <ul className="mt-4 space-y-2 text-[15px] text-slate-700 dark:text-slate-200">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-navy-700 dark:text-slate-300" />
              <span>10 AI Assistant uses per day (resets at midnight)</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-navy-700 dark:text-slate-300" />
              <span>Unlimited Pay, HRA &amp; Leave Calculators</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-navy-700 dark:text-slate-300" />
              <span>1-Click Copy, Word (.doc) download &amp; Print PDF</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-navy-700 dark:text-slate-300" />
              <span>Up to 5 recent chat threads &amp; 5 Saved Drafts</span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border-2 border-amber-400/80 dark:border-amber-500/70 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h3 className="text-lg font-bold text-navy-900 dark:text-slate-100">Pro Plan</h3>
            </div>
            <span className="rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
              {isPro ? 'Active on This Browser' : 'Pro Access Code'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Built for busy Establishment, Accounts &amp; Commercial sections.
          </p>
          <ul className="mt-4 space-y-2 text-[15px] text-slate-700 dark:text-slate-200">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Unlimited daily AI Assistant uses</strong>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Priority long-document reading for lengthy circulars</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Unlimited saved chat threads &amp; Saved Drafts</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 mt-1 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>All exports, Rajbhasha tools &amp; calculators included</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Request & Activate Row */}
      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'lg:grid-cols-2'} gap-4`}>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-navy-50/60 dark:bg-slate-800/60 p-5">
          <h4 className="font-semibold text-navy-900 dark:text-slate-100">
            Request a Pro Access Code
          </h4>
          <p className="mt-1.5 text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Want unlimited daily access for yourself or your office section? Send a quick email to
            discuss and receive your personal Pro Access Code.
          </p>

          <div className="mt-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-[15px] font-medium text-navy-900 dark:text-slate-100 select-all">
            {CONTACT_EMAIL}
          </div>

          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <a
              href={MAILTO_URL}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 text-white px-4 py-2.5 text-sm font-semibold transition-colors"
            >
              <Mail className="w-4 h-4" />
              <span>Email to Request Pro Code</span>
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-navy-900 dark:text-slate-100 transition-colors"
            >
              {emailCopied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-300">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Email Address</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5">
          {isPro ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
                <ShieldCheck className="w-5 h-5" />
                <span>Pro Plan is Active on This Browser</span>
              </div>
              <p className="text-[15px] text-slate-600 dark:text-slate-300">
                Active Pro Access Code:{' '}
                <span className="font-semibold text-navy-900 dark:text-slate-100">{proCode}</span>
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                You have unlimited daily AI Assistant uses, priority long-document analysis, and
                unlimited saved threads &amp; drafts.
              </p>
              <button
                type="button"
                onClick={() => {
                  deactivatePro();
                  setFeedback(null);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-600 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Switch Back to Free Plan on This Browser
              </button>
            </div>
          ) : (
            <form onSubmit={handleActivate} className="space-y-3">
              <label
                htmlFor={compact ? 'modal-pro-code-input' : 'page-pro-code-input'}
                className="block font-semibold text-navy-900 dark:text-slate-100"
              >
                Enter Pro Access Code
              </label>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Already received your code? Enter it below to unlock unlimited access immediately.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id={compact ? 'modal-pro-code-input' : 'page-pro-code-input'}
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="e.g., RAIL2026"
                    autoComplete="off"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 pl-9 pr-3 py-2.5 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  {submitting ? 'Checking...' : 'Activate Pro'}
                </button>
              </div>
              {feedback && (
                <p
                  role="status"
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
