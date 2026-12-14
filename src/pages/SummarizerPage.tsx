import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  FileSearch,
  FileText,
  Loader2,
  MessageSquare,
  Upload,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useRailDesk } from '../context/RailDeskContext';
import { generateCircularSummary } from '../lib/apiClient';
import {
  copyToClipboard,
  downloadAsWordDoc,
  stripFormattingForOffice,
} from '../lib/exporters';
import type { CircularSummaryResult } from '../types/raildesk';

const FOCUS_OPTIONS = [
  'General Summary & Put-Up Note',
  'Establishment & Staff Impact',
  'Accounts & Billing Compliance',
  'Reply to Grievance / Representation',
];

const SAMPLE_CIRCULAR = `GOVERNMENT OF INDIA (BHARAT SARKAR)
MINISTRY OF RAILWAYS (RAIL MANTRALAYA)
(RAILWAY BOARD)

RBE No. 118/2026
No. E(NG)I/2026/TR/14
New Delhi, dated 04.12.2026

The General Managers (P),
All Indian Railways & Production Units.

Sub: Timelines for processing Inter-Railway Request Transfer (IRRT) applications via HRMS module.

Ref: Board's letter of even number dated 14.08.2025.

1. It has come to the notice of Railway Board that Inter-Railway Request Transfer applications submitted by Non-Gazetted Group 'C' staff through HRMS are facing delays beyond 60 days at the forwarding Divisional level due to incomplete Vigilance / DAR clearance verification.
2. In order to ensure uniform processing, all Divisions are directed to complete initial service record verification and DAR/Vigilance clearance within 21 working days from the date of online submission in HRMS.
3. Priority registers must be updated by the 5th of every month and confirmed by the Senior Divisional Personnel Officer (Sr. DPO).
4. Zonal Railways shall submit a consolidated monthly pendency status report for cases older than 45 days to Board's office by the 10th of each month starting January 2027.
5. Please acknowledge receipt and ensure strict compliance across all Personnel Branches.`;

export function SummarizerPage() {
  const {
    officeProfile,
    proCode,
    canRunAiAction,
    recordSuccessfulAiUse,
    openLimitModal,
    maxDocumentChars,
    openInChat,
  } = useRailDesk();

  const [circularText, setCircularText] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [focus, setFocus] = useState(FOCUS_OPTIONS[0]);
  const [readingFile, setReadingFile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<CircularSummaryResult | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setReadingFile(true);
    try {
      const { extractDocumentText } = await import('../lib/pdfExtractor');
      const extracted = await extractDocumentText(file, maxDocumentChars);
      setCircularText(extracted.text);
      setSourceName(extracted.fileName);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to extract text from that file.'
      );
    } finally {
      setReadingFile(false);
    }
  };

  const handleSummarize = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || readingFile) return;

    if (circularText.trim().length < 30) {
      setErrorMsg('Please paste the circular text or upload a readable PDF/TXT file.');
      return;
    }

    if (!canRunAiAction) {
      openLimitModal();
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await generateCircularSummary(
        {
          circularText: circularText.trim(),
          focus,
          sourceName: sourceName.trim() || undefined,
          officeProfile,
        },
        proCode
      );
      setSummary(res);
      recordSuccessfulAiUse();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not summarize this circular right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReply = async () => {
    if (!summary) return;
    const ok = await copyToClipboard(stripFormattingForOffice(summary.putUpReply));
    if (ok) {
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2200);
    }
  };

  const handleRefineInChat = () => {
    if (!summary) return;
    const formattedContext = [
      `Circular Summary: ${summary.circularTitle}`,
      '',
      'Action Required & Deadlines:',
      ...summary.actionsAndDeadlines.map((item) => `- ${item}`),
      '',
      'Key Rules / Figures:',
      ...summary.keyRulesAndFigures.map((item) => `- ${item}`),
      '',
      'Ready-to-Submit Put-Up Note / Reply:',
      summary.putUpReply,
    ].join('\n');

    openInChat({
      title: summary.circularTitle || 'Circular Follow-Up',
      contextMessage: formattedContext,
      attachmentName: sourceName || 'Circular Text',
      attachmentText: circularText.slice(0, maxDocumentChars),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Circular Summarizer & Reply"
        description="Paste any Railway Board circular (RBE), DRM letter, or staff grievance — or upload a PDF — to get action points, key rules, and a ready put-up note."
        tips={[
          'Upload a PDF/TXT file or paste the text directly into the box below.',
          'You will receive 3 clean cards: Action Required & Deadlines, Key Rules / Figures, and a Ready-to-Submit Put-Up Note.',
          'Click "Refine in AI Chat" if you want to ask follow-up questions or customize the reply.',
        ]}
      />

      <form
        onSubmit={handleSummarize}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={readingFile || loading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-sm font-semibold text-navy-900 dark:text-slate-100 transition-colors"
            >
              {readingFile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Reading File...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Upload PDF / TXT</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setCircularText(SAMPLE_CIRCULAR);
                setSourceName('RBE_118_2026_Sample.txt');
                setErrorMsg(null);
              }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
            >
              Load Sample Circular
            </button>

            {sourceName && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 dark:bg-navy-800 px-3 py-1 text-xs font-medium text-navy-800 dark:text-amber-200">
                <FileText className="w-3.5 h-3.5" />
                <span>{sourceName}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="summarizer-focus"
              className="text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              Focus:
            </label>
            <select
              id="summarizer-focus"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
            >
              {FOCUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <textarea
          rows={7}
          value={circularText}
          onChange={(e) => setCircularText(e.target.value)}
          placeholder="Paste the text of a Railway Board circular (RBE), DRM letter, or staff representation here..."
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-3 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
        />

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-800 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Note: Please remove confidential employee names or PF numbers before uploading.
          </p>
          <button
            type="submit"
            disabled={loading || readingFile}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 disabled:opacity-60 text-white px-5 py-2.5 text-[15px] font-semibold transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing Circular...</span>
              </>
            ) : (
              <>
                <FileSearch className="w-4 h-4" />
                <span>Summarize &amp; Draft Put-Up Note</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Output: 3 Clean Cards */}
      {summary && !loading && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-slate-100">
                {summary.circularTitle}
              </h2>
              {summary.wasTrimmed && (
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                  This document was very long, so the opening portion was analyzed.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleRefineInChat}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 px-4 py-2 text-sm font-semibold text-navy-900 dark:text-amber-200 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Refine in AI Chat</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card 1 */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <h3 className="text-base font-bold text-navy-900 dark:text-slate-100">
                  Action Required &amp; Deadlines
                </h3>
              </div>
              <ul className="space-y-2 text-[15px] text-slate-700 dark:text-slate-200 list-disc pl-5">
                {summary.actionsAndDeadlines.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            {/* Card 2 */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <ClipboardList className="w-5 h-5 text-navy-700 dark:text-amber-400" />
                <h3 className="text-base font-bold text-navy-900 dark:text-slate-100">
                  Key Rules / Figures
                </h3>
              </div>
              <ul className="space-y-2 text-[15px] text-slate-700 dark:text-slate-200 list-disc pl-5">
                {summary.keyRulesAndFigures.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Card 3: Ready-to-Submit Put-Up Note / Reply */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-navy-900 dark:text-slate-100">
                Ready-to-Submit Put-Up Note / Reply
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyReply()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 text-white px-3.5 py-1.5 text-sm font-semibold transition-colors"
                >
                  {copiedReply ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Reply</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadAsWordDoc({
                      title: summary.circularTitle,
                      filename: `PutUpNote_${summary.circularTitle}`,
                      content: summary.putUpReply,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-1.5 text-sm font-semibold text-navy-900 dark:text-slate-100 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Word (.doc)</span>
                </button>
              </div>
            </div>

            <div className="whitespace-pre-wrap font-serif text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100">
              {stripFormattingForOffice(summary.putUpReply)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
