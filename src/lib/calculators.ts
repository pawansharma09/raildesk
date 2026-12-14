export type CityClass = 'X' | 'Y' | 'Z';

export interface PayLevelMeta {
  level: number;
  gradePayLabel: string;
  entryBasic: number;
  cells: number[];
}

function buildMatrixCells(entryBasic: number, count = 24): number[] {
  const cells = [entryBasic];
  for (let i = 1; i < count; i += 1) {
    const next = Math.round((cells[i - 1] * 1.03) / 100) * 100;
    cells.push(next);
  }
  return cells;
}

export const PAY_LEVELS: PayLevelMeta[] = [
  { level: 1, gradePayLabel: 'GP 1800', entryBasic: 18000, cells: buildMatrixCells(18000) },
  { level: 2, gradePayLabel: 'GP 1900', entryBasic: 19900, cells: buildMatrixCells(19900) },
  { level: 3, gradePayLabel: 'GP 2000', entryBasic: 21700, cells: buildMatrixCells(21700) },
  { level: 4, gradePayLabel: 'GP 2400', entryBasic: 25500, cells: buildMatrixCells(25500) },
  { level: 5, gradePayLabel: 'GP 2800', entryBasic: 29200, cells: buildMatrixCells(29200) },
  { level: 6, gradePayLabel: 'GP 4200', entryBasic: 35400, cells: buildMatrixCells(35400) },
  { level: 7, gradePayLabel: 'GP 4600', entryBasic: 44900, cells: buildMatrixCells(44900) },
  { level: 8, gradePayLabel: 'GP 4800', entryBasic: 47600, cells: buildMatrixCells(47600) },
  { level: 9, gradePayLabel: 'GP 5400 (PB-2)', entryBasic: 53100, cells: buildMatrixCells(53100) },
  { level: 10, gradePayLabel: 'GP 5400 (PB-3)', entryBasic: 56100, cells: buildMatrixCells(56100) },
];

export interface PayEstimateInput {
  level: number;
  basicPay: number;
  daPercent: number;
  cityClass: CityClass;
  isHigherTptaCity: boolean;
}

export interface PayEstimateResult {
  basicPay: number;
  daPercent: number;
  daAmount: number;
  hraPercent: number;
  hraAmount: number;
  taBase: number;
  taDaAmount: number;
  taTotal: number;
  grossPay: number;
  npsEmployeeEstimate: number;
}

export function getHraRatePercent(daPercent: number, cityClass: CityClass): number {
  if (daPercent >= 50) {
    return cityClass === 'X' ? 30 : cityClass === 'Y' ? 20 : 10;
  }
  if (daPercent >= 25) {
    return cityClass === 'X' ? 27 : cityClass === 'Y' ? 18 : 9;
  }
  return cityClass === 'X' ? 24 : cityClass === 'Y' ? 16 : 8;
}

export function getMinimumHraFloor(cityClass: CityClass): number {
  if (cityClass === 'X') return 5400;
  if (cityClass === 'Y') return 3600;
  return 1800;
}

export function getBaseTransportAllowance(
  level: number,
  basicPay: number,
  isHigherTptaCity: boolean
): number {
  if (level >= 9) {
    return isHigherTptaCity ? 7200 : 3600;
  }
  if (level >= 3 || basicPay >= 24200) {
    return isHigherTptaCity ? 3600 : 1800;
  }
  return isHigherTptaCity ? 1350 : 900;
}

export function calculateSeventhCpcPay(input: PayEstimateInput): PayEstimateResult {
  const basicPay = Math.max(0, Math.round(input.basicPay));
  const daPercent = Math.max(0, Number.isFinite(input.daPercent) ? input.daPercent : 0);

  const daAmount = Math.round((basicPay * daPercent) / 100);
  const hraPercent = getHraRatePercent(daPercent, input.cityClass);
  const rawHra = Math.round((basicPay * hraPercent) / 100);
  const hraAmount = basicPay > 0 ? Math.max(rawHra, getMinimumHraFloor(input.cityClass)) : 0;

  const taBase =
    basicPay > 0
      ? getBaseTransportAllowance(input.level, basicPay, input.isHigherTptaCity)
      : 0;
  const taDaAmount = Math.round((taBase * daPercent) / 100);
  const taTotal = taBase + taDaAmount;

  const grossPay = basicPay + daAmount + hraAmount + taTotal;
  const npsEmployeeEstimate = Math.round(((basicPay + daAmount) * 10) / 100);

  return {
    basicPay,
    daPercent,
    daAmount,
    hraPercent,
    hraAmount,
    taBase,
    taDaAmount,
    taTotal,
    grossPay,
    npsEmployeeEstimate,
  };
}

export type LeaveKind = 'LAP' | 'LHAP' | 'Commuted';

export interface LeaveEstimateInput {
  leaveType: LeaveKind;
  openingBalance: number;
  fromDate: string;
  toDate: string;
  excludedHolidays?: number;
}

export interface LeaveEstimateResult {
  validRange: boolean;
  calendarDays: number;
  netLeaveDays: number;
  effectiveDebit: number;
  remainingBalance: number;
  warnings: string[];
}

export function calculateRailwayLeaveBalance(input: LeaveEstimateInput): LeaveEstimateResult {
  const opening = Number.isFinite(input.openingBalance) ? input.openingBalance : 0;
  const excluded = Math.max(0, Math.floor(input.excludedHolidays || 0));

  if (!input.fromDate || !input.toDate) {
    return {
      validRange: false,
      calendarDays: 0,
      netLeaveDays: 0,
      effectiveDebit: 0,
      remainingBalance: opening,
      warnings: [],
    };
  }

  const start = new Date(`${input.fromDate}T00:00:00`);
  const end = new Date(`${input.toDate}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return {
      validRange: false,
      calendarDays: 0,
      netLeaveDays: 0,
      effectiveDebit: 0,
      remainingBalance: opening,
      warnings: ['"To Date" must be the same as or after "From Date".'],
    };
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const calendarDays = Math.round((end.getTime() - start.getTime()) / msPerDay) + 1;
  const netLeaveDays = Math.max(0, calendarDays - excluded);
  const effectiveDebit = input.leaveType === 'Commuted' ? netLeaveDays * 2 : netLeaveDays;
  const remainingBalance = opening - effectiveDebit;

  const warnings: string[] = [];
  if (remainingBalance < 0) {
    warnings.push(
      `Insufficient ${input.leaveType === 'LAP' ? 'LAP' : 'LHAP'} balance (short by ${Math.abs(
        remainingBalance
      )} days).`
    );
  }
  if (input.leaveType === 'LAP' && netLeaveDays > 180) {
    warnings.push('LAP granted in a single spell generally should not exceed 180 days under IREC.');
  }
  if (input.leaveType === 'LAP' && opening > 315) {
    warnings.push('Standard LAP maximum accumulation limit is 300 days (+15 current half-year).');
  }

  return {
    validRange: true,
    calendarDays,
    netLeaveDays,
    effectiveDebit,
    remainingBalance,
    warnings,
  };
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
