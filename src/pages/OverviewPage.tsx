import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  Calculator,
  Check,
  FileSearch,
  FileText,
  Languages,
  MessageSquare,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useRailDesk } from '../context/RailDeskContext';
import type { OfficeProfile } from '../types/raildesk';

const TOOL_CARDS = [
  {
    to: '/chat',
    title: 'AI Office Chat',
    description: 'Ask office questions, polish letters, get Excel formulas, or discuss an attached circular.',
    icon: MessageSquare,
  },
  {
    to: '/drafter',
    title: 'Noting & Letter Drafter',
    description: 'Create formatted Office Notes, Memorandums, Leave Orders, Transfers, and RTI replies.',
    icon: FileText,
  },
  {
    to: '/summarizer',
    title: 'Circular Summarizer & Reply',
    description: 'Turn long Railway Board circulars or DRM letters into action points and a put-up note.',
    icon: FileSearch,
  },
  {
    to: '/rajbhasha',
    title: 'Rajbhasha Hindi Translator',
    description: 'Translate office text between English and official Hindi, and copy common phrases.',
    icon: Languages,
  },
  {
    to: '/calculators',
    title: 'Railway Calculators',
    description: 'Estimate 7th CPC Pay, DA, HRA, TA, and LAP/LHAP leave balances with instant order drafts.',
    icon: Calculator,
    badge: '100% Free',
  },
  {
    to: '/upgrade',
    title: 'Plans & Pro Access',
    description: 'Check your daily AI Assistant uses, compare plans, or enter a Pro Access Code.',
    icon: Award,
  },
];

const DEPARTMENT_SUGGESTIONS = [
  'Personnel Branch (Establishment)',
  'Accounts & Finance Department',
  'Commercial Branch',
  'General Administration',
  'Operating Branch',
  'Engineering Department',
  'Mechanical / Carriage & Wagon',
];

export function OverviewPage() {
  const { officeProfile, updateOfficeProfile, isPro, dailyRemaining, dailyLimit } = useRailDesk();

  const [formState, setFormState] = useState<OfficeProfile>(officeProfile);
  const [profileExpanded, setProfileExpanded] = useState(
    !officeProfile.divisionZone && !officeProfile.department && !officeProfile.signatory
  );
  const [savedToast, setSavedToast] = useState(false);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    updateOfficeProfile({
      divisionZone: formState.divisionZone.trim(),
      department: formState.department.trim(),
      place: formState.place.trim(),
      signatory: formState.signatory.trim(),
      filePrefix: formState.filePrefix.trim(),
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  const hasSavedProfile = Boolean(
    officeProfile.divisionZone || officeProfile.department || officeProfile.signatory
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Your daily workspace for Indian Railway noting, circular review, Rajbhasha translation, and pay or leave calculations."
        tips={[
          'Save your Office Profile once below so every drafted letter automatically shows your Division, Branch, and Signatory block.',
          'Pick any tool card below to begin. No sign-in is required to start working.',
        ]}
      />

      {/* Welcome Banner */}
      <section className="rounded-2xl bg-navy-900 text-white p-6 sm:p-7 shadow-sm border border-navy-800">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Welcome to RailDesk{officeProfile.department ? ` — ${officeProfile.department}` : ''}
            </h2>
            <p className="mt-2 text-[15.5px] text-slate-200 leading-relaxed">
              Draft official Railway letters, translate to Rajbhasha Hindi, summarize long
              circulars, and calculate pay/leave in seconds. Designed cleanly for Establishment,
              Accounts, Commercial, and General Administration offices.
            </p>
          </div>

          <div className="shrink-0 rounded-xl bg-navy-800/90 border border-navy-700 px-4 py-3 text-sm">
            <div className="text-xs font-medium text-amber-300 uppercase tracking-wide">
              Today&apos;s Allowance
            </div>
            <div className="mt-1 font-semibold text-white">
              {isPro ? 'Pro Plan: Unlimited Uses' : `${dailyRemaining} of ${dailyLimit} AI uses left`}
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              Pay &amp; Leave Calculators are always unlimited
            </div>
          </div>
        </div>
      </section>

      {/* 2x3 Grid of Clickable Tool Cards */}
      <section aria-label="Office Tools">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {TOOL_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-navy-600 dark:hover:border-amber-400/70 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-50 dark:bg-navy-800 text-navy-900 dark:text-amber-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    {card.badge && (
                      <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3.5 text-lg font-bold text-navy-900 dark:text-slate-100 group-hover:text-navy-700 dark:group-hover:text-amber-300 transition-colors">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-[15px] text-slate-600 dark:text-slate-300 leading-snug">
                    {card.description}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-800 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                  <span>Open Tool</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick Office Profile Shortcut */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-slate-100">
                Office Profile Shortcut
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {hasSavedProfile
                  ? `${officeProfile.divisionZone || 'Zone / Division'} • ${
                      officeProfile.department || 'Branch'
                    } • ${officeProfile.signatory || 'Signatory'}`
                  : 'Save your Division/Zone, Department, and Signatory once so every drafted letter auto-fills your header.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setProfileExpanded((prev) => !prev)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm font-semibold text-navy-900 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {profileExpanded ? 'Hide Profile Form' : 'Edit Office Profile'}
          </button>
        </div>

        {profileExpanded && (
          <form onSubmit={handleSaveProfile} className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-division"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1.5"
                >
                  Railway Zone / Division Name
                </label>
                <input
                  id="profile-division"
                  type="text"
                  value={formState.divisionZone}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, divisionZone: e.target.value }))
                  }
                  placeholder="e.g., Western Railway, Mumbai Central Division"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-dept"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1.5"
                >
                  Department / Branch
                </label>
                <input
                  id="profile-dept"
                  type="text"
                  list="rail-department-list"
                  value={formState.department}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, department: e.target.value }))
                  }
                  placeholder="e.g., Personnel Branch (Establishment)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                />
                <datalist id="rail-department-list">
                  {DEPARTMENT_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="profile-signatory"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1.5"
                >
                  Signatory Designation
                </label>
                <input
                  id="profile-signatory"
                  type="text"
                  value={formState.signatory}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, signatory: e.target.value }))
                  }
                  placeholder="e.g., Office Superintendent (Estt.) / Sr. DPO"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="profile-place"
                    className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1.5"
                  >
                    Station / Place
                  </label>
                  <input
                    id="profile-place"
                    type="text"
                    value={formState.place}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, place: e.target.value }))
                    }
                    placeholder="e.g., Mumbai Central"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-prefix"
                    className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1.5"
                  >
                    Default File Prefix (Optional)
                  </label>
                  <input
                    id="profile-prefix"
                    type="text"
                    value={formState.filePrefix}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, filePrefix: e.target.value }))
                    }
                    placeholder="e.g., WR/BCT/E/2026/"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
              >
                <span>Save Office Profile</span>
              </button>

              {savedToast && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <Check className="w-4 h-4" />
                  <span>Office Profile saved in this browser.</span>
                </span>
              )}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
