import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  MessageSquarePlus,
  Paperclip,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { FormattedOutput } from '../components/FormattedOutput';
import { PageHeader } from '../components/PageHeader';
import { useRailDesk } from '../context/RailDeskContext';
import { sendOfficeChatTurn } from '../lib/apiClient';
import {
  copyToClipboard,
  downloadAsWordDoc,
  stripFormattingForOffice,
} from '../lib/exporters';
import type { ChatMessage, ChatThread } from '../types/raildesk';

const STARTER_CHIPS = [
  'Draft a polite reminder memo',
  'Translate a paragraph to official Hindi',
  'Give an Excel formula for leave register',
  'Summarize an attached circular',
] as const;

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildThreadTitle(firstText: string): string {
  const clean = firstText.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Office Conversation';
  return clean.length > 42 ? `${clean.slice(0, 42)}...` : clean;
}

export function ChatPage() {
  const {
    officeProfile,
    proCode,
    isPro,
    canRunAiAction,
    recordSuccessfulAiUse,
    openLimitModal,
    chatThreads,
    activeThreadId,
    setActiveThreadId,
    upsertThread,
    deleteThread,
    createNewThread,
    pendingChatInput,
    clearPendingChatInput,
    maxDocumentChars,
    maxSavedThreads,
  } = useRailDesk();

  const activeThread: ChatThread | null =
    chatThreads.find((t) => t.id === activeThreadId) || chatThreads[0] || null;

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [helperNotice, setHelperNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (pendingChatInput) {
      setInput(pendingChatInput);
      clearPendingChatInput();
      composerRef.current?.focus();
    }
  }, [pendingChatInput, clearPendingChatInput]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, sending]);

  const ensureThread = (): ChatThread => {
    if (activeThread) return activeThread;
    return createNewThread();
  };

  const handleNewChat = () => {
    setErrorMsg(null);
    setHelperNotice(null);
    setInput('');
    createNewThread();
    composerRef.current?.focus();
  };

  const handleAttachFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setHelperNotice(null);
    setReadingFile(true);

    try {
      const { extractDocumentText } = await import('../lib/pdfExtractor');
      const extracted = await extractDocumentText(file, maxDocumentChars);
      const targetThread = ensureThread();
      const updated: ChatThread = {
        ...targetThread,
        attachmentName: extracted.fileName,
        attachmentText: extracted.text,
        attachmentPages: extracted.pageCount,
        attachmentTrimmed: extracted.trimmed,
        updatedAt: new Date().toISOString(),
      };
      upsertThread(updated);
      setActiveThreadId(updated.id);

      if (extracted.trimmed) {
        setHelperNotice(
          `"${extracted.fileName}" was attached. Only the opening sections of this lengthy document could fit for reading.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not read that file. Please try another PDF or TXT.'
      );
    } finally {
      setReadingFile(false);
    }
  };

  const handleRemoveAttachment = () => {
    if (!activeThread) return;
    const updated: ChatThread = {
      ...activeThread,
      attachmentName: undefined,
      attachmentText: undefined,
      attachmentPages: undefined,
      attachmentTrimmed: undefined,
      updatedAt: new Date().toISOString(),
    };
    upsertThread(updated);
    setHelperNotice(null);
  };

  const sendMessageText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending || readingFile) return;

    if (!canRunAiAction) {
      openLimitModal();
      return;
    }

    setErrorMsg(null);
    setHelperNotice(null);

    const thread = ensureThread();
    const userMsg: ChatMessage = {
      id: makeId('msg'),
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const updatedMessages = [...thread.messages, userMsg];
    const nextTitle =
      thread.messages.length === 0 ? buildThreadTitle(trimmed) : thread.title;

    const optimisticThread: ChatThread = {
      ...thread,
      title: nextTitle,
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
    };

    upsertThread(optimisticThread);
    setActiveThreadId(optimisticThread.id);
    setInput('');
    setSending(true);

    try {
      const response = await sendOfficeChatTurn(
        {
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content })),
          attachmentText: optimisticThread.attachmentText,
          attachmentName: optimisticThread.attachmentName,
          officeProfile,
        },
        proCode
      );

      const assistantMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'assistant',
        content: response.reply,
        createdAt: new Date().toISOString(),
      };

      upsertThread({
        ...optimisticThread,
        messages: [...updatedMessages, assistantMsg],
        updatedAt: new Date().toISOString(),
      });

      recordSuccessfulAiUse();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'The AI Assistant could not reply right now. Please try again.'
      );
      // Restore the text to composer if it failed before getting a reply
      upsertThread(thread);
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleChipClick = (chip: (typeof STARTER_CHIPS)[number]) => {
    if (sending) return;
    setErrorMsg(null);
    setHelperNotice(null);

    if (chip === 'Translate a paragraph to official Hindi') {
      setInput('Please translate this office paragraph into official Rajbhasha Hindi:\n\n');
      composerRef.current?.focus();
      return;
    }

    if (chip === 'Summarize an attached circular') {
      if (activeThread?.attachmentText) {
        void sendMessageText(
          'Please summarize the attached circular with clear action points, deadlines, and key rules.'
        );
      } else {
        setInput(
          'Please summarize this circular and list key action points and deadlines:\n\n'
        );
        setHelperNotice(
          'Click "Attach File (PDF / TXT)" below to attach your circular, or paste its text above and press Send.'
        );
        composerRef.current?.focus();
      }
      return;
    }

    void sendMessageText(chip);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessageText(input);
    }
  };

  const handleCopyBubble = async (msg: ChatMessage) => {
    const ok = await copyToClipboard(stripFormattingForOffice(msg.content));
    if (ok) {
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const messages = activeThread?.messages || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Office Chat"
        description="Have a direct back-and-forth conversation to draft memos, edit letters, get Excel formulas, or ask follow-up questions on an attached circular."
        tips={[
          'Start typing right away — no file upload is required.',
          'Use "Attach File (PDF / TXT)" if you want to ask multiple follow-up questions on a Railway Board circular or letter.',
          'Every AI Assistant reply has 1-click Copy and Download Word (.doc) buttons.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Recent Conversations Panel */}
        <aside className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 text-white px-3.5 py-2.5 text-sm font-semibold transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          <div className="mt-4">
            <div className="flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <span>Recent Conversations</span>
              {!isPro && <span>Max {maxSavedThreads}</span>}
            </div>

            {chatThreads.length === 0 ? (
              <p className="mt-3 px-1 text-sm text-slate-500 dark:text-slate-400">
                No conversations yet. Start by typing a question or picking a suggestion.
              </p>
            ) : (
              <ul className="mt-2 space-y-1 max-h-[340px] lg:max-h-[480px] overflow-y-auto">
                {chatThreads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id;
                  return (
                    <li key={thread.id} className="group flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveThreadId(thread.id);
                          setErrorMsg(null);
                          setHelperNotice(null);
                        }}
                        className={`flex-1 min-w-0 text-left rounded-lg px-3 py-2 text-sm transition-colors ${
                          isSelected
                            ? 'bg-navy-50 dark:bg-navy-800 text-navy-900 dark:text-amber-200 font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="truncate">{thread.title}</div>
                        {thread.attachmentName && (
                          <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            File: {thread.attachmentName}
                          </div>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteThread(thread.id)}
                        aria-label={`Delete conversation ${thread.title}`}
                        className="rounded-md p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Main Chat Surface */}
        <section className="lg:col-span-9 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm min-h-[560px]">
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 max-h-[540px]">
            {messages.length === 0 ? (
              <div className="py-8 text-center max-w-2xl mx-auto">
                <h2 className="text-lg font-bold text-navy-900 dark:text-slate-100">
                  How can I assist your office today?
                </h2>
                <p className="mt-1.5 text-[15px] text-slate-600 dark:text-slate-300">
                  Type any office request below, attach a circular to ask questions about it, or
                  pick a quick starter:
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                  {STARTER_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleChipClick(chip)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-navy-600 dark:hover:border-amber-400 hover:bg-navy-50 dark:hover:bg-slate-800 px-3.5 py-2 text-sm font-medium text-navy-900 dark:text-slate-100 transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 ${
                        isUser
                          ? 'bg-navy-900 text-white'
                          : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap text-[15.5px] leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <>
                          <FormattedOutput text={msg.content} />
                          <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleCopyBubble(msg)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-navy-900 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  <span className="text-emerald-700 dark:text-emerald-300">
                                    Copied!
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                downloadAsWordDoc({
                                  title: activeThread?.title || 'RailDesk Reply',
                                  filename: activeThread?.title || 'RailDesk_Office_Reply',
                                  content: msg.content,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold text-navy-900 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download Word (.doc)</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-3 text-[15px] text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600 dark:text-amber-400" />
                  <span>Preparing helpful office reply...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer Footer */}
          <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
            {/* Attached File Chip */}
            {activeThread?.attachmentName && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 px-3 py-1.5 text-sm font-medium text-navy-900 dark:text-amber-100">
                  <FileText className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                  <span className="truncate max-w-[260px] sm:max-w-sm">
                    {activeThread.attachmentName}
                    {activeThread.attachmentPages
                      ? ` (${activeThread.attachmentPages} ${
                          activeThread.attachmentPages === 1 ? 'page' : 'pages'
                        })`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveAttachment}
                    aria-label="Remove attached file"
                    className="rounded p-0.5 text-slate-500 hover:bg-amber-200/70 dark:hover:bg-amber-900 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {helperNotice && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
                {helperNotice}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-800 dark:text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <textarea
                ref={composerRef}
                rows={3}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your question, letter wording to edit, or ask about the attached file..."
                className="w-full resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-[15.5px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    onChange={(e) => void handleAttachFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={readingFile || sending}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 px-3 py-2 text-sm font-medium text-navy-900 dark:text-slate-200 transition-colors"
                  >
                    {readingFile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Reading file...</span>
                      </>
                    ) : (
                      <>
                        <Paperclip className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Attach File (PDF / TXT)</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!input.trim() || sending || readingFile}
                  onClick={() => void sendMessageText(input)}
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 disabled:opacity-50 text-white px-5 py-2 text-sm font-semibold transition-colors"
                >
                  <span>{sending ? 'Sending...' : 'Send'}</span>
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Note: Please remove confidential names or PF numbers before uploading official files.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
