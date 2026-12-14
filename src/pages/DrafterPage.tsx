import { useEffect, useState, type FormEvent } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  MessageSquare,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useRailDesk } from '../context/RailDeskContext';
import { generateNotingDraft, type NotingResponse } from '../lib/apiClient';
import {
  copyToClipboard,
  downloadAsWordDoc,
  formatOfficialDate,
  stripFormattingForOffice,
} from '../lib/exporters';
import type {
  DrafterLanguage,
  DrafterTemplate,
  DrafterTone,
  SavedDraft,
} from '../types/raildesk';

const TEMPLATES: DrafterTemplate[] = [
  'Office Note (Green Sheet)',
  'Memorandum / Show Cause',
  'Leave Sanction Order',
  'Forwarding Letter',
  'Transfer / Relieving Order',
  'RTI Reply Draft',
];

const TONES: DrafterTone[] = ['Routine', 'Urgent', 'Strict'];

const LANGUAGES: DrafterLanguage[] = [
  'English',
  'Official Rajbhasha Hindi',
  'Bilingual Side-by-Side',
];

const SAMPLE_BY_TEMPLATE: Record<
  DrafterTemplate,
  { subject: string; recipient: string; keyPoints: string }
> = {
  'Office Note (Green Sheet)': {
    subject: 'Sanction of pending Overtime Allowance (OTA) bills for Coaching Depot staff',
    recipient: 'Sr. Divisional Personnel Officer',
    keyPoints:
      '- 14 Technician Grade-II staff performed extra duty during special train diversion from 02.11.2026 to 06.11.2026.\n- Duty rosters verified by SSE (C&W) and countersigned by Coaching Depot Officer.\n- Total claim checked with muster roll; fund availability confirmed under Revenue Head.\n- Submitted for administrative approval before forwarding to Accounts.',
  },
  'Memorandum / Show Cause': {
    subject: 'Unauthorized absence from duty without prior sanction of leave',
    recipient: 'Shri Ramesh Verma, Pointsman-B (Station Yard)',
    keyPoints:
      '- Absent from assigned roster shift continuously from 01.12.2026 to 08.12.2026 without prior leave application or medical intimation.\n- Directed to submit written explanation within 07 days of receipt of this Memorandum.\n- Failure to reply may invite disciplinary action under Railway Servants (D&A) Rules.',
  },
  'Leave Sanction Order': {
    subject: 'Sanction of 12 days Leave on Average Pay (LAP)',
    recipient: 'Smt. Kavita Joshi, Senior Clerk (Commercial)',
    keyPoints:
      '- Employee applied for 12 days LAP from 18.12.2026 to 29.12.2026 on domestic grounds.\n- Opening LAP balance verified in leave register: 146 days.\n- Remaining balance after deduction: 134 days.\n- Local work arrangement made internally without extra cost.',
  },
  'Forwarding Letter': {
    subject: 'Forwarding of Service Book and Last Pay Certificate (LPC) on inter-division transfer',
    recipient: 'Senior Divisional Personnel Officer, Ajmer Division (NWR)',
    keyPoints:
      '- Reference HQ transfer order dated 20.11.2026.\n- Employee relieved on 30.11.2026 (AN).\n- Original Service Book (Vol I & II), Leave Account, and duly signed LPC enclosed.\n- Kindly acknowledge receipt.',
  },
  'Transfer / Relieving Order': {
    subject: 'Relieving Order on mutual transfer — Commercial Clerk',
    recipient: 'Shri Anil Kulkarni, Commercial Clerk',
    keyPoints:
      '- Approved mutual transfer with counterpart at Pune Division vide HQ letter dated 25.11.2026.\n- Relieved from present station on 14.12.2026 (AN) after handing over cash/ticket stock.\n- Directed to report to Sr. DCM office Pune within admissible joining period.',
  },
  'RTI Reply Draft': {
    subject: 'Supply of information under Right to Information Act, 2005',
    recipient: 'Shri Deepak Nair (RTI Applicant)',
    keyPoints:
      '- Reference RTI application dated 24.11.2026 received in this office on 28.11.2026.\n- Point 1: Total sanctioned strength of OS in Personnel Branch is 12; working strength is 10.\n- Point 2: Copy of latest seniority list is available on official Zonal portal and 2 pages enclosed.\n- Include standard 30-day First Appellate Authority details.',
  },
};

export function DrafterPage() {
  const {
    officeProfile,
    proCode,
    isPro,
    canRunAiAction,
    recordSuccessfulAiUse,
    openLimitModal,
    drafterPrefill,
    clearDrafterPrefill,
    savedDrafts,
    addSavedDraft,
    deleteSavedDraft,
    maxSavedDrafts,
    openInChat,
  } = useRailDesk();

  const defaultFileNo = officeProfile.filePrefix
    ? `${officeProfile.filePrefix}${new Date().getFullYear()}/`
    : `E/ESTT/${new Date().getFullYear()}/`;

  const [template, setTemplate] = useState<DrafterTemplate>('Office Note (Green Sheet)');
  const [fileNo, setFileNo] = useState(defaultFileNo);
  const [date, setDate] = useState(() => formatOfficialDate());
  const [recipient, setRecipient] = useState('');
  const [subject, setSubject] = useState('');
  const [keyPoints, setKeyPoints] = useState('');
  const [tone, setTone] = useState<DrafterTone>('Routine');
  const [language, setLanguage] = useState<DrafterLanguage>('English');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<NotingResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [draftSavedToast, setDraftSavedToast] = useState(false);

  useEffect(() => {
    if (drafterPrefill) {
      setTemplate(drafterPrefill.template);
      setSubject(drafterPrefill.subject);
      setRecipient(drafterPrefill.recipient || '');
      setKeyPoints(drafterPrefill.keyPoints);
      if (drafterPrefill.tone) setTone(drafterPrefill.tone);
      if (drafterPrefill.language) setLanguage(drafterPrefill.language);
      if (drafterPrefill.fileNo) setFileNo(drafterPrefill.fileNo);
      clearDrafterPrefill();
    }
  }, [drafterPrefill, clearDrafterPrefill]);

  const handleLoadSample = () => {
    const sample = SAMPLE_BY_TEMPLATE[template];
    setSubject(sample.subject);
    setRecipient(sample.recipient);
    setKeyPoints(sample.keyPoints);
    setErrorMsg(null);
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!subject.trim() && !keyPoints.trim()) {
      setErrorMsg('Please enter a Subject or Key Points before generating the draft.');
      return;
    }

    if (!canRunAiAction) {
      openLimitModal();
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const generated = await generateNotingDraft(
        {
          template,
          subject: subject.trim(),
          keyPoints: keyPoints.trim(),
          recipient: recipient.trim(),
          tone,
          language,
          fileNo: fileNo.trim(),
          date: date.trim(),
          officeProfile,
        },
        proCode
      );
      setResult(generated);
      recordSuccessfulAiUse();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not prepare the draft right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyForEOffice = async () => {
    if (!result) return;
    const textToCopy = result.bilingual
      ? `ENGLISH VERSION\n\n${stripFormattingForOffice(
          result.englishText || ''
        )}\n\n========================================\n\nराजभाषा हिंदी\n\n${stripFormattingForOffice(
          result.hindiText || ''
        )}`
      : stripFormattingForOffice(result.text);

    const ok = await copyToClipboard(textToCopy);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadWord = () => {
    if (!result) return;
    downloadAsWordDoc({
      title: subject || template,
      filename: `${template}_${subject || 'Draft'}`,
      content: result.text,
      bilingual: result.bilingual
        ? {
            englishText: result.englishText || result.text,
            hindiText: result.hindiText || result.text,
          }
        : null,
    });
  };

  const handleSaveDraft = () => {
    if (!result) return;
    const draft: SavedDraft = {
      id: `draft_${Date.now()}`,
      title: subject.trim() || template,
      template,
      subject: subject.trim(),
      language,
      content: result.text,
      englishContent: result.englishText,
      hindiContent: result.hindiText,
      createdAt: new Date().toISOString(),
    };
    addSavedDraft(draft);
    setDraftSavedToast(true);
    window.setTimeout(() => setDraftSavedToast(false), 2200);
  };

  const handleOpenSavedDraft = (draft: SavedDraft) => {
    setTemplate(draft.template);
    setSubject(draft.subject);
    setLanguage(draft.language);
    setResult({
      bilingual: draft.language === 'Bilingual Side-by-Side',
      text: draft.content,
      englishText: draft.englishContent,
      hindiText: draft.hindiContent,
    });
  };

  const handleContinueInChat = () => {
    if (!result) return;
    const draftBody = result.bilingual
      ? `English Draft:\n\n${result.englishText}\n\nHindi Draft:\n\n${result.hindiText}`
      : result.text;

    openInChat({
      title: subject.trim() || template,
      contextMessage: `Here is the ${template} draft ready for editing:\n\n${draftBody}`,
      initialPrompt: '',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Noting & Letter Drafter"
        description="Draft structured Green Sheet office notes, memorandums, sanction orders, and RTI replies ready for e-Office or printing."
        tips={[
          'Select one of the 6 Railway document formats below, then enter your Subject and brief points in English or Hindi.',
          'Your saved Office Profile automatically fills your Division, Branch, and Signatory details.',
          'After generating, use "Copy for e-Office", "Download Word (.doc)", "Print / Save PDF", or "Continue Editing in AI Chat".',
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Form Panel */}
        <form
          onSubmit={handleGenerate}
          className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4 no-print"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-semibold text-navy-900 dark:text-slate-100">
                Document Format
              </span>
              <button
                type="button"
                onClick={handleLoadSample}
                className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline"
              >
                Load Sample Points
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TEMPLATES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTemplate(item)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm font-medium transition-colors ${
                    template === item
                      ? 'border-navy-900 bg-navy-900 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-navy-950'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-navy-400'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="draft-fileno"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                File / Reference No.
              </label>
              <input
                id="draft-fileno"
                type="text"
                value={fileNo}
                onChange={(e) => setFileNo(e.target.value)}
                placeholder="e.g., WR/BCT/E/2026/104"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
              />
            </div>

            <div>
              <label
                htmlFor="draft-date"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Date
              </label>
              <input
                id="draft-date"
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="DD.MM.YYYY"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="draft-recipient"
              className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
            >
              Recipient / Addressed To
            </label>
            <input
              id="draft-recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="e.g., Sr. DPO / Concerned Employee Designation"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="draft-subject"
              className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
            >
              Subject
            </label>
            <input
              id="draft-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Sanction of 12 days LAP / Forwarding of LPC"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="draft-points"
              className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
            >
              Key Points (Plain English or Hindi notes)
            </label>
            <textarea
              id="draft-points"
              rows={5}
              value={keyPoints}
              onChange={(e) => setKeyPoints(e.target.value)}
              placeholder="Enter facts, dates, rule references, or bullet points..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="draft-tone"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Tone
              </label>
              <select
                id="draft-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as DrafterTone)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="draft-lang"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Output Language
              </label>
              <select
                id="draft-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as DrafterLanguage)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-800 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 disabled:opacity-60 text-white px-5 py-3 text-[15px] font-semibold transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Preparing Official Draft...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Official Draft</span>
              </>
            )}
          </button>
        </form>

        {/* Right Formatted Output Panel */}
        <section className="xl:col-span-7 space-y-4">
          {/* Action Toolbar */}
          {result && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm no-print">
              <button
                type="button"
                onClick={() => void handleCopyForEOffice()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 text-white px-3.5 py-2 text-sm font-semibold transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Copied for e-Office!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy for e-Office</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadWord}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-sm font-semibold text-navy-900 dark:text-slate-100 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-sm font-semibold text-navy-900 dark:text-slate-100 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>

              <button
                type="button"
                onClick={handleContinueInChat}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 px-3.5 py-2 text-sm font-semibold text-navy-900 dark:text-amber-200 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Continue Editing in AI Chat</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                {draftSavedToast ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700 dark:text-emerald-300">Saved</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-4 h-4" />
                    <span>Save Draft</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Stationery Preview */}
          <div className="print-only-sheet rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm min-h-[420px]">
            {!result && !loading && (
              <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500 dark:text-slate-400">
                <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-base font-semibold text-navy-900 dark:text-slate-200">
                  Your formatted Railway letter or office note will appear here
                </p>
                <p className="mt-1 text-sm max-w-md">
                  Fill in the details on the left or click &ldquo;Load Sample Points&rdquo; to preview
                  how standard Indian Railway drafts look.
                </p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-amber-600 dark:text-amber-400 mb-3" />
                <p className="text-[15.5px] font-medium text-navy-900 dark:text-slate-200">
                  Drafting {template} in standard Indian Railway format...
                </p>
              </div>
            )}

            {result && !loading && (
              result.bilingual ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/40 dark:bg-slate-950/50">
                    <div className="mb-3 pb-2 border-b border-slate-200 dark:border-slate-700 text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-amber-300">
                      English Version
                    </div>
                    <div className="whitespace-pre-wrap font-serif text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100">
                      {stripFormattingForOffice(result.englishText || result.text)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-4 bg-slate-50/40 dark:bg-slate-950/50">
                    <div className="mb-3 pb-2 border-b border-slate-200 dark:border-slate-700 text-xs font-bold uppercase tracking-wider text-navy-800 dark:text-amber-300">
                      राजभाषा हिंदी (Official Hindi)
                    </div>
                    <div className="whitespace-pre-wrap text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100">
                      {stripFormattingForOffice(result.hindiText || result.text)}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  className={`whitespace-pre-wrap text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100 ${
                    language === 'English' ? 'font-serif' : 'font-sans'
                  }`}
                >
                  {stripFormattingForOffice(result.text)}
                </div>
              )
            )}
          </div>

          {/* Saved Drafts Panel */}
          {savedDrafts.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm no-print">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-bold text-navy-900 dark:text-slate-100">
                  Saved Drafts ({savedDrafts.length}
                  {!isPro ? ` / ${maxSavedDrafts}` : ''})
                </h3>
              </div>
              <div className="space-y-1.5">
                {savedDrafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenSavedDraft(draft)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="truncate text-sm font-semibold text-navy-900 dark:text-slate-100 hover:underline">
                        {draft.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {draft.template} • {draft.language}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteSavedDraft(draft.id)}
                      aria-label={`Delete saved draft ${draft.title}`}
                      className="rounded p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
