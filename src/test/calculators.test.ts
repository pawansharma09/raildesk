import { describe, expect, it } from 'vitest';
import {
  calculateRailwayLeaveBalance,
  calculateSeventhCpcPay,
  getHraRatePercent,
} from '../lib/calculators';

describe('7th CPC Pay & Allowance Estimator', () => {
  it('switches HRA slab accurately when DA crosses 25% and 50%', () => {
    expect(getHraRatePercent(17, 'X')).toBe(24);
    expect(getHraRatePercent(42, 'Y')).toBe(18);
    expect(getHraRatePercent(53, 'X')).toBe(30);
    expect(getHraRatePercent(53, 'Y')).toBe(20);
    expect(getHraRatePercent(53, 'Z')).toBe(10);
  });

  it('computes Level 6 gross pay in Class Y city accurately', () => {
    const res = calculateSeventhCpcPay({
      level: 6,
      basicPay: 35400,
      daPercent: 53,
      cityClass: 'Y',
      isHigherTptaCity: false,
    });
    expect(res.daAmount).toBe(18762);
    expect(res.hraAmount).toBe(7080);
    expect(res.taBase).toBe(1800);
    expect(res.taDaAmount).toBe(954);
    expect(res.taTotal).toBe(2754);
    expect(res.grossPay).toBe(35400 + 18762 + 7080 + 2754);
  });

  it('applies higher TA slab for Level 1/2 when basic pay reaches 24200', () => {
    const lower = calculateSeventhCpcPay({
      level: 1,
      basicPay: 18000,
      daPercent: 50,
      cityClass: 'X',
      isHigherTptaCity: true,
    });
    const upgraded = calculateSeventhCpcPay({
      level: 1,
      basicPay: 24200,
      daPercent: 50,
      cityClass: 'X',
      isHigherTptaCity: true,
    });
    expect(lower.taBase).toBe(1350);
    expect(upgraded.taBase).toBe(3600);
  });
});

describe('Railway LAP / LHAP Leave Estimator', () => {
  it('calculates inclusive LAP leave and remaining balance', () => {
    const res = calculateRailwayLeaveBalance({
      leaveType: 'LAP',
      openingBalance: 120,
      fromDate: '2026-12-10',
      toDate: '2026-12-14',
      excludedHolidays: 0,
    });
    expect(res.validRange).toBe(true);
    expect(res.calendarDays).toBe(5);
    expect(res.effectiveDebit).toBe(5);
    expect(res.remainingBalance).toBe(115);
    expect(res.warnings).toHaveLength(0);
  });

  it('debits double LHAP days for Commuted Leave and warns if negative', () => {
    const res = calculateRailwayLeaveBalance({
      leaveType: 'Commuted',
      openingBalance: 8,
      fromDate: '2026-12-01',
      toDate: '2026-12-06',
      excludedHolidays: 1,
    });
    expect(res.validRange).toBe(true);
    expect(res.calendarDays).toBe(6);
    expect(res.netLeaveDays).toBe(5);
    expect(res.effectiveDebit).toBe(10);
    expect(res.remainingBalance).toBe(-2);
    expect(res.warnings.length).toBeGreaterThan(0);
  });
});
