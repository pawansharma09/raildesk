import type {
  ChatThread,
  DailyUsageState,
  OfficeProfile,
  SavedDraft,
  ThemeMode,
} from '../types/raildesk';

export const FREE_DAILY_LIMIT = 10;
export const FREE_MAX_THREADS = 5;
export const FREE_MAX_DRAFTS = 5;

const KEYS = {
  theme: 'raildesk_theme',
  profile: 'raildesk_office_profile',
  usage: 'raildesk_daily_usage',
  proCode: 'raildesk_pro_code',
  threads: 'raildesk_chat_threads',
  drafts: 'raildesk_saved_drafts',
};

export const DEFAULT_OFFICE_PROFILE: OfficeProfile = {
  divisionZone: '',
  department: '',
  place: '',
  signatory: '',
  filePrefix: '',
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore browser quota failures gracefully
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(KEYS.theme);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // Ignore storage issues
  }
  if (typeof document !== 'undefined') {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }
}

export function loadOfficeProfile(): OfficeProfile {
  const saved = safeReadJson<Partial<OfficeProfile>>(KEYS.profile, {});
  return {
    divisionZone: String(saved.divisionZone || ''),
    department: String(saved.department || ''),
    place: String(saved.place || ''),
    signatory: String(saved.signatory || ''),
    filePrefix: String(saved.filePrefix || ''),
  };
}

export function saveOfficeProfile(profile: OfficeProfile): void {
  safeWriteJson(KEYS.profile, profile);
}

export function loadProCode(): string {
  try {
    return (window.localStorage.getItem(KEYS.proCode) || '').trim();
  } catch {
    return '';
  }
}

export function saveProCode(code: string): void {
  try {
    const clean = code.trim().toUpperCase();
    if (clean) {
      window.localStorage.setItem(KEYS.proCode, clean);
    } else {
      window.localStorage.removeItem(KEYS.proCode);
    }
  } catch {
    // Ignore storage issues
  }
}

export function loadDailyUsage(now: Date = new Date()): DailyUsageState {
  const today = getLocalDateKey(now);
  const stored = safeReadJson<Partial<DailyUsageState>>(KEYS.usage, {});
  if (stored.date !== today) {
    const fresh: DailyUsageState = { date: today, used: 0 };
    safeWriteJson(KEYS.usage, fresh);
    return fresh;
  }
  const used = typeof stored.used === 'number' && stored.used >= 0 ? stored.used : 0;
  return { date: today, used: Math.min(used, FREE_DAILY_LIMIT) };
}

export function incrementDailyUsage(now: Date = new Date()): DailyUsageState {
  const current = loadDailyUsage(now);
  const next: DailyUsageState = {
    date: current.date,
    used: Math.min(FREE_DAILY_LIMIT, current.used + 1),
  };
  safeWriteJson(KEYS.usage, next);
  return next;
}

export function loadChatThreads(): ChatThread[] {
  const items = safeReadJson<ChatThread[]>(KEYS.threads, []);
  return Array.isArray(items) ? items : [];
}

export function saveChatThreads(threads: ChatThread[], isPro: boolean): ChatThread[] {
  const capped = isPro ? threads : threads.slice(0, FREE_MAX_THREADS);
  safeWriteJson(KEYS.threads, capped);
  return capped;
}

export function loadSavedDrafts(): SavedDraft[] {
  const items = safeReadJson<SavedDraft[]>(KEYS.drafts, []);
  return Array.isArray(items) ? items : [];
}

export function saveDraftsList(drafts: SavedDraft[], isPro: boolean): SavedDraft[] {
  const capped = isPro ? drafts : drafts.slice(0, FREE_MAX_DRAFTS);
  safeWriteJson(KEYS.drafts, capped);
  return capped;
}
