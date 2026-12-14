import { useMemo, useState } from 'react';
import { Calculator, CalendarDays, FileText, Info } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useRailDesk } from '../context/RailDeskContext';
import {
  calculateRailwayLeaveBalance,
  calculateSeventhCpcPay,
  formatInr,
  PAY_LEVELS,
  type CityClass,
  type LeaveKind,
} from '../lib/calculators';
import { formatOfficialDate } from '../lib/exporters';

function formatIsoToIndian(isoDate: string): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

export function CalculatorsPage() {
  const { openInDrafter } = useRailDesk();

  // 7th CPC Pay Estimator state
  const [selectedLevel, setSelectedLevel] = useState<number>(6);
  const [basicPay, setBasicPay] = useState<number>(35400);
  const [daPercent, setDaPercent] = useState<number>(53);
  const [cityClass, setCityClass] = useState<CityClass>('Y');
  const [isHigherTptaCity, setIsHigherTptaCity] = useState<boolean>(false);

  const currentLevelMeta = useMemo(
    () => PAY_LEVELS.find((l) => l.level === selectedLevel) || PAY_LEVELS[0],
    [selectedLevel]
  );

  const handleLevelChange = (nextLevel: number) => {
    setSelectedLevel(nextLevel);
    const meta = PAY_LEVELS.find((l) => l.level === nextLevel);
    if (meta) {
      setBasicPay(meta.entryBasic);
    }
  };

  const handleCityChange = (nextCity: CityClass) => {
    setCityClass(nextCity);
    setIsHigherTptaCity(nextCity === 'X');
  };

  const payResult = useMemo(
    () =>
      calculateSeventhCpcPay({
        level: selectedLevel,
        basicPay,
        daPercent,
        cityClass,
        isHigherTptaCity,
      }),
    [selectedLevel, basicPay, daPercent, cityClass, isHigherTptaCity]
  );

  // Leave Balance Estimator state
  const todayIso = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }, []);

  const [employeeLabel, setEmployeeLabel] = useState('');
  const [leaveType, setLeaveType] = useState<LeaveKind>('LAP');
  const [openingBalance, setOpeningBalance] = useState<number>(120);
  const [fromDate, setFromDate] = useState<string>(todayIso);
  const [toDate, setToDate] = useState<string>(todayIso);
  const [excludedHolidays, setExcludedHolidays] = useState<number>(0);

  const leaveResult = useMemo(
    () =>
      calculateRailwayLeaveBalance({
        leaveType,
        openingBalance,
        fromDate,
        toDate,
        excludedHolidays,
      }),
    [leaveType, openingBalance, fromDate, toDate, excludedHolidays]
  );

  const handleDraftPayNote = () => {
    openInDrafter({
      template: 'Office Note (Green Sheet)',
      subject: `Pay Calculation & Fixation Estimate under 7th CPC — Level ${selectedLevel}`,
      recipient: 'Sr. Divisional Personnel Officer / Accounts Section',
      tone: 'Routine',
      language: 'English',
      keyPoints: [
        `- Pay Level: Level ${selectedLevel} (${currentLevelMeta.gradePayLabel})`,
        `- Basic Pay: ${formatInr(payResult.basicPay)}`,
        `- Dearness Allowance (DA @ ${payResult.daPercent}%): ${formatInr(payResult.daAmount)}`,
        `- House Rent Allowance (HRA — City Class ${cityClass} @ ${payResult.hraPercent}%): ${formatInr(
          payResult.hraAmount
        )}`,
        `- Transport Allowance (Base ${formatInr(payResult.taBase)} + DA ${formatInr(
          payResult.taDaAmount
        )}): ${formatInr(payResult.taTotal)}`,
        `- Estimated Gross Pay: ${formatInr(payResult.grossPay)} per month`,
        `- Submitted for verification against Service Book / IPAS pay record and approval.`,
      ].join('\n'),
    });
  };

  const handleGenerateLeaveOrder = () => {
    const leaveLabel =
      leaveType === 'Commuted'
        ? 'Commuted Leave (on medical grounds, 2x LHAP debit)'
        : leaveType === 'LAP'
          ? 'Leave on Average Pay (LAP)'
          : 'Leave on Half Average Pay (LHAP)';

    const durationText = leaveResult.validRange
      ? `${leaveResult.netLeaveDays} day(s) from ${formatIsoToIndian(
          fromDate
        )} to ${formatIsoToIndian(toDate)}`
      : `${formatOfficialDate()}`;

    openInDrafter({
      template: 'Leave Sanction Order',
      subject: `Sanction of ${leaveResult.netLeaveDays || '[X]'} days ${leaveType} — ${
        employeeLabel.trim() || '[Employee Name & Designation]'
      }`,
      recipient: employeeLabel.trim() || '[Employee Name & Designation]',
      tone: 'Routine',
      language: 'English',
      keyPoints: [
        `- Employee: ${employeeLabel.trim() || '[Employee Name & Designation]'}`,
        `- Leave Type: ${leaveLabel}`,
        `- Period: ${durationText}${
          excludedHolidays > 0 ? ` (${excludedHolidays} prefix/suffix/holiday excluded)` : ''
        }`,
        `- Opening Balance: ${openingBalance} days`,
        `- Total Days Debited: ${leaveResult.effectiveDebit} days`,
        `- Closing Balance after sanction: ${leaveResult.remainingBalance} days`,
        `- Local arrangement managed without additional cost; copy to Bill Section & Service Book.`,
      ].join('\n'),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Railway Calculators"
        description="Calculate 7th CPC Gross Pay (Basic, DA, HRA, TA) and LAP / LHAP Leave Balances instantly, then create a ready office note or sanction order in one click."
        badge={
          <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-3 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            100% Free &amp; Unlimited
          </span>
        }
        tips={[
          'All calculations run instantly on your screen and do not use your daily AI Assistant count.',
          'Adjust the DA % anytime to match the latest Railway Board order.',
          'Use "Draft Pay Fixation Note" or "Generate Leave Sanction Order" to send your exact numbers straight into the Letter Drafter.',
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Calculator 1: 7th CPC Pay, DA, HRA & TA Estimator */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-50 dark:bg-navy-800 text-navy-900 dark:text-amber-300">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-slate-100">
                7th CPC Pay, DA, HRA &amp; TA Estimator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pay Levels 1 to 10 • Automatic HRA slab adjustment when DA reaches 25% or 50%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="calc-level"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Pay Level (7th CPC)
              </label>
              <select
                id="calc-level"
                value={selectedLevel}
                onChange={(e) => handleLevelChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              >
                {PAY_LEVELS.map((item) => (
                  <option key={item.level} value={item.level}>
                    Level {item.level} ({item.gradePayLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-cell"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Quick Pay Matrix Cell
              </label>
              <select
                id="calc-cell"
                value={
                  currentLevelMeta.cells.includes(basicPay) ? String(basicPay) : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    setBasicPay(Number(e.target.value));
                  }
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              >
                {currentLevelMeta.cells.map((cell, idx) => (
                  <option key={cell} value={cell}>
                    Cell {idx + 1} — {formatInr(cell)}
                  </option>
                ))}
                {!currentLevelMeta.cells.includes(basicPay) && (
                  <option value="custom">Custom Basic Pay ({formatInr(basicPay)})</option>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-basic"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Basic Pay (₹)
              </label>
              <input
                id="calc-basic"
                type="number"
                min={0}
                step={100}
                value={basicPay}
                onChange={(e) => setBasicPay(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="calc-da"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                DA Rate (%)
              </label>
              <input
                id="calc-da"
                type="number"
                min={0}
                max={200}
                step={1}
                value={daPercent}
                onChange={(e) => setDaPercent(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-navy-900 dark:text-slate-200">
              City Class (for HRA)
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['X', 'Y', 'Z'] as CityClass[]).map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => handleCityChange(cls)}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                    cityClass === cls
                      ? 'border-navy-900 bg-navy-900 text-white dark:border-amber-400 dark:bg-amber-500 dark:text-navy-950'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  Class {cls}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 pt-1 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isHigherTptaCity}
                onChange={(e) => setIsHigherTptaCity(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-700"
              />
              <span>Higher Transport Allowance (TPTA) City</span>
            </label>
          </div>

          {/* Results Summary Box */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">Basic Pay</span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {formatInr(payResult.basicPay)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">
                Dearness Allowance ({payResult.daPercent}%)
              </span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {formatInr(payResult.daAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">
                House Rent Allowance (Class {cityClass} • {payResult.hraPercent}%)
              </span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {formatInr(payResult.hraAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">
                Transport Allowance ({formatInr(payResult.taBase)} + DA)
              </span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {formatInr(payResult.taTotal)}
              </span>
            </div>

            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <span className="text-base font-bold text-navy-900 dark:text-slate-100">
                Estimated Gross Pay
              </span>
              <span className="text-xl font-bold text-amber-700 dark:text-amber-300">
                {formatInr(payResult.grossPay)}
              </span>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-1">
              <span>Approx. NPS Employee Share (10% of Basic+DA)</span>
              <span>{formatInr(payResult.npsEmployeeEstimate)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDraftPayNote}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 text-white px-4 py-3 text-[15px] font-semibold transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Draft Pay Fixation Note</span>
          </button>
        </section>

        {/* Calculator 2: LAP / LHAP Leave Balance Estimator */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900 dark:text-slate-100">
                LAP / LHAP Leave Balance Estimator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Railway Leave Rules • Supports LAP, LHAP &amp; Commuted Leave (2× debit)
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="leave-emp"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Employee Name &amp; Designation (Optional)
              </label>
              <input
                id="leave-emp"
                type="text"
                value={employeeLabel}
                onChange={(e) => setEmployeeLabel(e.target.value)}
                placeholder="e.g., Shri Suresh Yadav, Senior Clerk (Estt.)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="leave-type"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
                >
                  Leave Type
                </label>
                <select
                  id="leave-type"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveKind)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
                >
                  <option value="LAP">LAP (Leave on Average Pay)</option>
                  <option value="LHAP">LHAP (Half Average Pay)</option>
                  <option value="Commuted">Commuted Leave (2× LHAP debit)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="leave-opening"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
                >
                  Opening Balance (Days)
                </label>
                <input
                  id="leave-opening"
                  type="number"
                  min={0}
                  step={1}
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="leave-from"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
                >
                  Leave From Date
                </label>
                <input
                  id="leave-from"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="leave-to"
                  className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
                >
                  Leave To Date
                </label>
                <input
                  id="leave-to"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="leave-excluded"
                className="block text-sm font-semibold text-navy-900 dark:text-slate-200 mb-1"
              >
                Excluded Prefix / Suffix Holidays (Days, Optional)
              </label>
              <input
                id="leave-excluded"
                type="number"
                min={0}
                step={1}
                value={excludedHolidays}
                onChange={(e) => setExcludedHolidays(Math.max(0, Number(e.target.value) || 0))}
                className="w-full sm:w-48 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-[15px] text-slate-900 dark:text-slate-100 focus:border-navy-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Leave Calculation Summary */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">Inclusive Calendar Days</span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {leaveResult.calendarDays} days
              </span>
            </div>
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">Net Leave Days Applied</span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {leaveResult.netLeaveDays} days
              </span>
            </div>
            <div className="flex items-center justify-between text-[15px]">
              <span className="text-slate-600 dark:text-slate-300">
                Days Debited from {leaveType === 'LAP' ? 'LAP' : 'LHAP'} Account
              </span>
              <span className="font-semibold text-navy-900 dark:text-slate-100">
                {leaveResult.effectiveDebit} days
              </span>
            </div>

            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <span className="text-base font-bold text-navy-900 dark:text-slate-100">
                Remaining {leaveType === 'LAP' ? 'LAP' : 'LHAP'} Balance
              </span>
              <span
                className={`text-xl font-bold ${
                  leaveResult.remainingBalance < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {leaveResult.remainingBalance} days
              </span>
            </div>

            <div className="flex items-start gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                Railway credit cycle: +15 LAP &amp; +10 LHAP credited in advance on 1st January and
                1st July every year.
              </span>
            </div>
          </div>

          {leaveResult.warnings.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-sm text-amber-900 dark:text-amber-200 space-y-1"
            >
              {leaveResult.warnings.map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={!leaveResult.validRange}
            onClick={handleGenerateLeaveOrder}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-navy-950 disabled:opacity-50 text-white px-4 py-3 text-[15px] font-semibold transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Leave Sanction Order</span>
          </button>
        </section>
      </div>
    </div>
  );
}
