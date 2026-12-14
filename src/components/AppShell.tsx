import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Award,
  Building2,
  Calculator,
  FileSearch,
  FileText,
  Home,
  Languages,
  Menu,
  MessageSquare,
  Moon,
  ShieldCheck,
  Sun,
  TrainFront,
  X,
} from 'lucide-react';
import { useRailDesk } from '../context/RailDeskContext';
import { DailyLimitModal } from './DailyLimitModal';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Home, end: true },
  { to: '/chat', label: 'AI Office Chat', icon: MessageSquare, end: false },
  { to: '/drafter', label: 'Noting & Letter Drafter', icon: FileText, end: false },
  { to: '/summarizer', label: 'Circular Summarizer', icon: FileSearch, end: false },
  { to: '/rajbhasha', label: 'Rajbhasha Translator', icon: Languages, end: false },
  { to: '/calculators', label: 'Railway Calculators', icon: Calculator, end: false },
  { to: '/upgrade', label: 'Plans & Pro Access', icon: Award, end: false },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    theme,
    toggleTheme,
    officeProfile,
    isPro,
    dailyRemaining,
    dailyLimit,
  } = useRailDesk();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const profileSummary = [officeProfile.divisionZone, officeProfile.department]
    .filter((v) => v.trim().length > 0)
    .join(' • ');

  const usagePercent = isPro
    ? 100
    : Math.max(0, Math.min(100, Math.round((dailyRemaining / dailyLimit) * 100)));

  const sidebarContent = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-100">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-navy-800 px-5 py-4">
        <NavLink
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-navy-950 shadow-sm">
            <TrainFront className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight text-white leading-tight">
              RailDesk
            </div>
            <div className="text-xs font-medium text-amber-300/95">
              Railway Office Assistant
            </div>
          </div>
        </NavLink>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-navy-800 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Saved Office Profile Badge */}
      {profileSummary && (
        <div className="mx-3 mt-3 rounded-lg border border-navy-700/80 bg-navy-800/70 px-3 py-2 text-xs text-slate-200">
          <div className="flex items-center gap-1.5 font-semibold text-amber-300">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            <span>Active Office Profile</span>
          </div>
          <div className="mt-0.5 truncate text-slate-200">{profileSummary}</div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-medium transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white shadow-sm ring-1 ring-amber-400/40'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0 text-amber-400" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Theme Toggle & Daily Usage Counter Footer */}
      <div className="border-t border-navy-800 p-3.5 space-y-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-lg border border-navy-700 bg-navy-800/70 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-navy-800 transition-colors"
        >
          <span className="flex items-center gap-2">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-amber-300" />
            ) : (
              <Sun className="h-4 w-4 text-amber-300" />
            )}
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="text-xs text-slate-400">Switch</span>
        </button>

        {isPro ? (
          <div className="rounded-xl border border-amber-400/40 bg-navy-800/90 p-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Pro Plan Active</span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Unlimited daily AI Assistant uses enabled.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-navy-700 bg-navy-950/60 p-3.5">
            <div className="text-xs font-medium text-slate-200">
              Free Plan: <span className="font-bold text-amber-300">{dailyRemaining}</span> of{' '}
              {dailyLimit} uses left today
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-navy-800">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            <NavLink
              to="/upgrade"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-semibold text-navy-950 transition-colors"
            >
              Upgrade to Unlimited
            </NavLink>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Header Bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-navy-800 bg-navy-900 px-4 py-3 text-white lg:hidden no-print">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-navy-950">
            <TrainFront className="h-4 w-4" />
          </div>
          <span className="font-bold tracking-tight">RailDesk</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-navy-800 px-2.5 py-1 text-xs font-medium text-amber-300">
            {isPro ? 'Pro Unlimited' : `${dailyRemaining}/${dailyLimit} today`}
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-1.5 text-slate-200 hover:bg-navy-800"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 no-print">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>

      <DailyLimitModal />
    </div>
  );
}
