import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { verifyProAccessCode } from '../lib/apiClient';
import {
  FREE_DAILY_LIMIT,
  FREE_MAX_DRAFTS,
  FREE_MAX_THREADS,
  getLocalDateKey,
  incrementDailyUsage,
  loadChatThreads,
  loadDailyUsage,
  loadOfficeProfile,
  loadProCode,
  loadSavedDrafts,
  loadTheme,
  saveChatThreads,
  saveDraftsList,
  saveOfficeProfile,
  saveProCode,
  saveTheme,
} from '../lib/storage';
import type {
  ChatPrefill,
  ChatThread,
  DailyUsageState,
  DrafterPrefill,
  OfficeProfile,
  SavedDraft,
  ThemeMode,
} from '../types/raildesk';

interface RailDeskContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  officeProfile: OfficeProfile;
  updateOfficeProfile: (profile: OfficeProfile) => void;
  proCode: string;
  isPro: boolean;
  activatePro: (code: string) => Promise<{ valid: boolean; message: string }>;
  deactivatePro: () => void;
  dailyUsage: DailyUsageState;
  dailyRemaining: number;
  dailyLimit: number;
  canRunAiAction: boolean;
  recordSuccessfulAiUse: () => void;
  limitModalOpen: boolean;
  openLimitModal: () => void;
  closeLimitModal: () => void;
  chatThreads: ChatThread[];
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  upsertThread: (thread: ChatThread) => void;
  deleteThread: (id: string) => void;
  createNewThread: () => ChatThread;
  savedDrafts: SavedDraft[];
  addSavedDraft: (draft: SavedDraft) => void;
  deleteSavedDraft: (id: string) => void;
  drafterPrefill: DrafterPrefill | null;
  clearDrafterPrefill: () => void;
  openInDrafter: (prefill: DrafterPrefill) => void;
  openInChat: (prefill: ChatPrefill) => void;
  pendingChatInput: string | null;
  clearPendingChatInput: () => void;
  maxDocumentChars: number;
  maxSavedThreads: number;
  maxSavedDrafts: number;
}

const RailDeskContext = createContext<RailDeskContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function RailDeskProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [officeProfile, setOfficeProfile] = useState<OfficeProfile>(() => loadOfficeProfile());
  const [proCode, setProCode] = useState<string>(() => loadProCode());
  const [dailyUsage, setDailyUsage] = useState<DailyUsageState>(() => loadDailyUsage());
  const [limitModalOpen, setLimitModalOpen] = useState(false);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() => loadChatThreads());
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => {
    const existing = loadChatThreads();
    return existing.length > 0 ? existing[0].id : null;
  });
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => loadSavedDrafts());
  const [drafterPrefill, setDrafterPrefill] = useState<DrafterPrefill | null>(null);
  const [pendingChatInput, setPendingChatInput] = useState<string | null>(null);

  const isPro = Boolean(proCode);

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Automatically reset counter at local midnight even if the tab stays open overnight
  useEffect(() => {
    const checkDateRollover = () => {
      const currentDay = getLocalDateKey();
      setDailyUsage((prev) => {
        if (prev.date !== currentDay) {
          return loadDailyUsage();
        }
        return prev;
      });
    };

    const timer = window.setInterval(checkDateRollover, 30_000);
    window.addEventListener('focus', checkDateRollover);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkDateRollover);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const updateOfficeProfile = useCallback((profile: OfficeProfile) => {
    setOfficeProfile(profile);
    saveOfficeProfile(profile);
  }, []);

  const activatePro = useCallback(async (code: string) => {
    const result = await verifyProAccessCode(code);
    if (result.valid) {
      const normalized = result.normalizedCode || code.trim().toUpperCase();
      saveProCode(normalized);
      setProCode(normalized);
    }
    return { valid: result.valid, message: result.message };
  }, []);

  const deactivatePro = useCallback(() => {
    saveProCode('');
    setProCode('');
  }, []);

  const dailyRemaining = isPro
    ? Number.POSITIVE_INFINITY
    : Math.max(0, FREE_DAILY_LIMIT - dailyUsage.used);

  const canRunAiAction = isPro || dailyRemaining > 0;

  const recordSuccessfulAiUse = useCallback(() => {
    if (isPro) return;
    const updated = incrementDailyUsage();
    setDailyUsage(updated);
  }, [isPro]);

  const openLimitModal = useCallback(() => setLimitModalOpen(true), []);
  const closeLimitModal = useCallback(() => setLimitModalOpen(false), []);

  const upsertThread = useCallback(
    (thread: ChatThread) => {
      setChatThreads((prev) => {
        const filtered = prev.filter((item) => item.id !== thread.id);
        const next = [thread, ...filtered];
        return saveChatThreads(next, isPro);
      });
    },
    [isPro]
  );

  const deleteThread = useCallback(
    (id: string) => {
      setChatThreads((prev) => {
        const next = prev.filter((item) => item.id !== id);
        const saved = saveChatThreads(next, isPro);
        setActiveThreadId((curr) => (curr === id ? saved[0]?.id || null : curr));
        return saved;
      });
    },
    [isPro]
  );

  const createNewThread = useCallback(() => {
    const newThread: ChatThread = {
      id: makeId('chat'),
      title: 'New Office Conversation',
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    setChatThreads((prev) => {
      const next = [newThread, ...prev];
      return saveChatThreads(next, isPro);
    });
    setActiveThreadId(newThread.id);
    return newThread;
  }, [isPro]);

  const addSavedDraft = useCallback(
    (draft: SavedDraft) => {
      setSavedDrafts((prev) => {
        const next = [draft, ...prev.filter((d) => d.id !== draft.id)];
        return saveDraftsList(next, isPro);
      });
    },
    [isPro]
  );

  const deleteSavedDraft = useCallback(
    (id: string) => {
      setSavedDrafts((prev) => {
        const next = prev.filter((d) => d.id !== id);
        return saveDraftsList(next, isPro);
      });
    },
    [isPro]
  );

  const openInDrafter = useCallback(
    (prefill: DrafterPrefill) => {
      setDrafterPrefill(prefill);
      navigate('/drafter');
    },
    [navigate]
  );

  const clearDrafterPrefill = useCallback(() => setDrafterPrefill(null), []);

  const openInChat = useCallback(
    (prefill: ChatPrefill) => {
      const now = new Date().toISOString();
      const messages = prefill.contextMessage
        ? [
            {
              id: makeId('msg'),
              role: 'assistant' as const,
              content: prefill.contextMessage,
              createdAt: now,
            },
          ]
        : [];

      const thread: ChatThread = {
        id: makeId('chat'),
        title: prefill.title || 'Draft Refinement',
        messages,
        attachmentName: prefill.attachmentName,
        attachmentText: prefill.attachmentText,
        updatedAt: now,
      };

      setChatThreads((prev) => {
        const next = [thread, ...prev];
        return saveChatThreads(next, isPro);
      });
      setActiveThreadId(thread.id);
      setPendingChatInput(prefill.initialPrompt || null);
      navigate('/chat');
    },
    [isPro, navigate]
  );

  const clearPendingChatInput = useCallback(() => setPendingChatInput(null), []);

  const value = useMemo<RailDeskContextValue>(
    () => ({
      theme,
      toggleTheme,
      officeProfile,
      updateOfficeProfile,
      proCode,
      isPro,
      activatePro,
      deactivatePro,
      dailyUsage,
      dailyRemaining,
      dailyLimit: FREE_DAILY_LIMIT,
      canRunAiAction,
      recordSuccessfulAiUse,
      limitModalOpen,
      openLimitModal,
      closeLimitModal,
      chatThreads,
      activeThreadId,
      setActiveThreadId,
      upsertThread,
      deleteThread,
      createNewThread,
      savedDrafts,
      addSavedDraft,
      deleteSavedDraft,
      drafterPrefill,
      clearDrafterPrefill,
      openInDrafter,
      openInChat,
      pendingChatInput,
      clearPendingChatInput,
      maxDocumentChars: isPro ? 45_000 : 25_000,
      maxSavedThreads: isPro ? Number.POSITIVE_INFINITY : FREE_MAX_THREADS,
      maxSavedDrafts: isPro ? Number.POSITIVE_INFINITY : FREE_MAX_DRAFTS,
    }),
    [
      theme,
      toggleTheme,
      officeProfile,
      updateOfficeProfile,
      proCode,
      isPro,
      activatePro,
      deactivatePro,
      dailyUsage,
      dailyRemaining,
      canRunAiAction,
      recordSuccessfulAiUse,
      limitModalOpen,
      openLimitModal,
      closeLimitModal,
      chatThreads,
      activeThreadId,
      upsertThread,
      deleteThread,
      createNewThread,
      savedDrafts,
      addSavedDraft,
      deleteSavedDraft,
      drafterPrefill,
      clearDrafterPrefill,
      openInDrafter,
      openInChat,
      pendingChatInput,
      clearPendingChatInput,
    ]
  );

  return <RailDeskContext.Provider value={value}>{children}</RailDeskContext.Provider>;
}

export function useRailDesk(): RailDeskContextValue {
  const ctx = useContext(RailDeskContext);
  if (!ctx) {
    throw new Error('useRailDesk must be used within RailDeskProvider');
  }
  return ctx;
}
