import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, Check, Copy, Download, Languages, Loader2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useRailDesk } from '../context/RailDeskContext';
import { translateRajbhashaText } from '../lib/apiClient';
import { copyToClipboard, downloadAsWordDoc } from '../lib/exporters';

const COMMON_PHRASES = [
  { hi: 'अवलोकनार्थ प्रस्तुत', en: 'Submitted for perusal' },
  { hi: 'अनुमोदनार्थ प्रस्तुत', en: 'Submitted for approval' },
  { hi: 'कार्यालय टिप्पण', en: 'Office Note' },
  { hi: 'ज्ञापन', en: 'Memorandum' },
  { hi: 'संलग्न', en: 'Enclosed / Attached' },
  { hi: 'स्वीकृत', en: 'Sanctioned / Approved' },
  { hi: 'यथाप्रस्तावित', en: 'As proposed' },
  { hi: 'आदेशार्थ प्रस्तुत', en: 'Put up for orders' },
  { hi: 'सूचनार्थ एवं आवश्यक कार्रवाई हेतु', en: 'For information & necessary action' },
  { hi: 'सेवा पुस्तिका में दर्ज किया जाए', en: 'To be entered in Service Book' },
  { hi: 'नियमानुसार', en: 'As per rules' },
  { hi: 'तत्काल कार्रवाई अपेक्षित है', en: 'Immediate action is solicited' },
  { hi: 'पूर्व संदर्भ', en: 'Previous reference' },
  { hi: 'अनुस्मारक', en: 'Reminder' },
  { hi: 'अनापत्ति प्रमाण पत्र', en: 'No Objection Certificate' },
  { hi: 'कार्यमुक्ति आदेश', en: 'Relieving Order' },
];

const SAMPLE_EN =
  'With reference to the subject cited above, the service book and leave account of the employee have been verified and are enclosed herewith for kind perusal and approval of the competent authority.';

const SAMPLE_HI =
  'उपर्युक्त विषय के संदर्भ में, कर्मचारी की सेवा पुस्तिका एवं अवकाश लेखा का सत्यापन कर लिया गया है तथा सक्षम प्राधिकारी के अवलोकनार्थ एवं अनुमोदनार्थ संलग्न प्रस्तुत है।';

export function RajbhashaPage() {
  const { proCode, canRunAiAction, recordSuccessfulAiUse, openLimitModal } = useRailDesk();

  const [direction, setDirection] = useState<'en-to-hi' | 'hi-to-en'>('en-to-hi');
  const [sourceText, setSourceText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedPhrase, setCopiedPhrase] = useState<string | null>(null);

  const handleSwapDirection = () => {
    setDirection((prev) => (prev === 'en-to-hi' ? 'hi-to-en' : 'en-to-hi'));
    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText('');
    }
    setErrorMsg(null);
  };

  const handleTranslate = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!sourceText.trim()) {
      setErrorMsg('Please enter English or Hindi office text to translate.');
      return;
    }

    if (!canRunAiAction) {
      openLimitModal();
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await translateRajbhashaText(
        {
          text: sourceText.trim(),
          direction,
        },
        proCode
      );
      setTranslatedText(res.translatedText);
      recordSuccessfulAiUse();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not translate the text right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyOutput = async () => {
    if (!translatedText) return;
    const ok = await copyToClipboard(translatedText);
    if (ok) {
      setCopiedOutput(true);
      window.setTimeout(() => setCopiedOutput(false), 2000);
    }
  };

  const handleCopyPhrase = async (phrase: string) => {
    const ok = await copyToClipboard(phrase);
    if (ok) {
      setCopiedPhrase(phrase);
      window.setTimeout(() => setCopiedPhrase(null), 1600);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rajbhasha Hindi Translator"
        description="Translate official correspondence between English and Indian Railway Rajbhasha Hindi, and copy common administrative phrases in one click."
        tips={[
          'Choose English to Official Hindi (or switch direction) and paste your paragraph.',
          'Click any of the 16 Common Office Phrases below to copy the exact Rajbhasha Hindi wording immediately.',
        ]}
      />

      {/* 2-Pane Translator */}
      <form
        onSubmit={handleTranslate}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-lg bg-navy-50 dark:bg-navy-800/80 px-3.5 py-2 text-sm font-semibold text-navy-900 dark:text-slate-100">
            <span>
              {direction === 'en-to-hi'
                ? 'English → Official Rajbhasha Hindi'
                : 'Official Rajbhasha Hindi → English'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSwapDirection}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-sm font-medium text-navy-900 dark:text-slate-200 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Swap Languages</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSourceText(direction === 'en-to-hi' ? SAMPLE_EN : SAMPLE_HI);
                setErrorMsg(null);
              }}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
            >
              Load Sample Sentence
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Source Pane */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="rajbhasha-source"
                className="text-sm font-semibold text-navy-900 dark:text-slate-200"
              >
                {direction === 'en-to-hi' ? 'Source Text (English)' : 'Source Text (Hindi)'}
              </label>
              {sourceText && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceText('');
                    setTranslatedText('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>
            <textarea
              id="rajbhasha-source"
              rows={9}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder={
                direction === 'en-to-hi'
                  ? 'Enter or paste English office noting, paragraph, or circular text...'
                  : 'यहाँ हिंदी कार्यालय टिप्पण या पत्र का पाठ लिखें या पेस्ट करें...'
              }
              className="flex-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-3 text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
            />
          </div>

          {/* Target Pane */}
          <div className="flex flex-col">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-semibold text-navy-900 dark:text-slate-200">
                {direction === 'en-to-hi'
                  ? 'Official Rajbhasha Hindi Output'
                  : 'Official English Output'}
              </span>

              {translatedText && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyOutput()}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold text-navy-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {copiedOutput ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-300">Copied!</span>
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
                        title: 'Rajbhasha Translation',
                        filename: 'RailDesk_Rajbhasha_Translation',
                        content: translatedText,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold text-navy-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Word (.doc)</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-[228px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/70 px-4 py-3 text-[15.5px] leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
              {loading ? (
                <div className="flex h-full items-center justify-center gap-2 text-slate-500">
                  <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
                  <span>Translating in official Railway style...</span>
                </div>
              ) : translatedText ? (
                translatedText
              ) : (
                <span className="text-slate-400">
                  Your official translation will appear here.
                </span>
              )}
            </div>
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

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 disabled:opacity-60 text-white px-6 py-2.5 text-[15px] font-semibold transition-colors"
          >
            <Languages className="w-4 h-4" />
            <span>{loading ? 'Translating...' : 'Translate Now'}</span>
          </button>
        </div>
      </form>

      {/* 16 One-Click Common Office Phrases */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-navy-900 dark:text-slate-100">
              16 Common Railway Office Phrases (Click to Copy)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Instant 1-click copy for daily green-sheet noting and e-Office comments — free and
              unlimited.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {COMMON_PHRASES.map((phrase) => {
            const isCopied = copiedPhrase === phrase.hi;
            return (
              <button
                key={phrase.hi}
                type="button"
                onClick={() => void handleCopyPhrase(phrase.hi)}
                className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  isCopied
                    ? 'border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/50'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:border-navy-500 dark:hover:border-amber-400'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[15px] font-semibold text-navy-900 dark:text-slate-100">
                    {phrase.hi}
                  </span>
                  {isCopied ? (
                    <Check className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-navy-700 dark:group-hover:text-amber-300" />
                  )}
                </div>
                <span className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {isCopied ? 'Copied to clipboard!' : phrase.en}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
