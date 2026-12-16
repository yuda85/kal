import { testGoal } from '../../../../../domain/testing.ts';
import { CHART_H, twoWeekChart, weekTitle, weightView } from './weight.logic';

// testGoal: starts 2026-09-01 at 90 kg, target 80.
const weighIns = [
  { date: '2026-09-15', kg: 88 },
  { date: '2026-09-17', kg: 87 },
  { date: '2026-09-26', kg: 87.2 },
  { date: '2026-09-27', kg: 86.8 },
  { date: '2026-09-29', kg: 86.4 },
];
const input = { today: '2026-09-30', goal: testGoal, weighIns, energy: [], lowDayThresholdKcal: 800 };

describe('weightView', () => {
  const v = weightView(input);

  it('leads with this week against last week', () => {
    expect(v.thisWeek.start).toBe('2026-09-27');
    expect(v.thisWeek.meanKg).toBeCloseTo(86.6, 10);
    expect(v.thisWeek.changeKg).toBeCloseTo(-0.6, 10);
    expect(v.week).toBe(v.thisWeek);
    expect(v.previous?.meanKg).toBeCloseTo(87.2, 10);
    expect(v.canGoBack).toBe(true);
    expect(v.canGoForward).toBe(false);
  });

  it('measures progress from the start weight with the latest week mean', () => {
    expect(v.currentKg).toBeCloseTo(86.6, 10);
    expect(v.lostKg).toBeCloseTo(3.4, 10);
    expect(v.leftKg).toBeCloseTo(6.6, 10);
    expect(v.progress).toBeCloseTo(0.34, 10);
  });

  it('lists this week from Sunday to today', () => {
    expect(v.days).toEqual([
      { date: '2026-09-27', kg: 86.8 },
      { date: '2026-09-28', kg: null },
      { date: '2026-09-29', kg: 86.4 },
      { date: '2026-09-30', kg: null },
    ]);
  });

  it('falls back to the last weighed week when this week has none', () => {
    const early = weightView({ ...input, weighIns: weighIns.slice(0, 3) });
    expect(early.thisWeek.meanKg).toBeNull();
    expect(early.currentKg).toBeCloseTo(87.2, 10);
  });

  it('shows a gain as an empty bar', () => {
    const up = weightView({ ...input, weighIns: [{ date: '2026-09-29', kg: 91 }] });
    expect(up.lostKg).toBeCloseTo(-1, 10);
    expect(up.progress).toBe(0);
    expect(up.leftKg).toBeCloseTo(11, 10);
  });

  it('charts this week and the week before, day by day', () => {
    expect(v.chart.labels).toHaveLength(14);
    expect(v.chart.points.map((p) => p.key)).toEqual(['2026-09-26', '2026-09-27', '2026-09-29']);
    expect(v.chart.means.map((m) => m.before)).toEqual([true, false]);
  });

  it('goes back to an earlier week: its days on the chart and in the list', () => {
    const back = weightView({ ...input, week: '2026-09-20' });
    expect(back.week.start).toBe('2026-09-20');
    expect(back.week.meanKg).toBeCloseTo(87.2, 10);
    expect(back.previous?.start).toBe('2026-09-13');
    expect(back.canGoForward).toBe(true);
    expect(back.chart.points.map((p) => p.key)).toEqual(['2026-09-15', '2026-09-17', '2026-09-26']);
    expect(back.days).toHaveLength(7);
    expect(back.days[0]).toEqual({ date: '2026-09-20', kg: null });
    expect(back.days[6]).toEqual({ date: '2026-09-26', kg: 87.2 });
    expect(back.thisWeek.start).toBe('2026-09-27');
  });

  it('stops at the goal start week', () => {
    // 09-01 is a Tuesday: the first week starts 08-30
    const first = weightView({ ...input, week: '2026-08-30' });
    expect(first.week.start).toBe('2026-08-30');
    expect(first.canGoBack).toBe(false);
    expect(first.previous).toBeNull();
    expect(weightView({ ...input, week: '2026-01-04' }).week.start).toBe('2026-08-30');
  });

  it('marks the 2 kg milestones on the bar and names the next one', () => {
    expect(v.ticks).toEqual([
      { pct: 20, reached: true },
      { pct: 40, reached: false },
      { pct: 60, reached: false },
      { pct: 80, reached: false },
    ]);
    expect(v.milestones.next).toMatchObject({ kg: 4, target: false });
    expect(v.milestones.next!.leftKg).toBeCloseTo(0.6, 10);
  });
});

describe('weekTitle', () => {
  it('names this week and earlier weeks', () => {
    expect(weekTitle('2026-09-27', '2026-09-27')).toBe('השבוע');
    expect(weekTitle('2026-09-20', '2026-09-27')).toBe('שבוע 20.9');
  });
});

describe('twoWeekChart', () => {
  const weeks = [
    { date: '2026-09-21', kg: 93 },
    { date: '2026-09-23', kg: 92.6 },
    { date: '2026-09-27', kg: 92.4 },
    { date: '2026-09-28', kg: 92.2 },
    { date: '2026-09-30', kg: 91.5 },
  ];
  const c = twoWeekChart(weeks, '2026-09-27', '2026-09-30');

  it('labels the 14 days from the Sunday before, and marks today', () => {
    expect(c.labels.map((l) => l.text)).toEqual(['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳', 'א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']);
    expect(c.labels.findIndex((l) => l.current)).toBe(10);
    expect(c.labels.filter((l) => l.before)).toHaveLength(7);
  });

  it('writes the weight only above the chosen week', () => {
    expect(c.points.map((p) => p.note)).toEqual([null, null, '92.4', '92.2', '91.5']);
    expect(c.points.map((p) => p.before)).toEqual([true, true, false, false, false]);
  });

  it('joins the weigh-ins of each week, but not the two weeks', () => {
    expect(c.lines).toHaveLength(2);
    expect(c.lines[1].split(' ')).toHaveLength(3);
  });

  it('draws each week mean over its own days, heavier higher', () => {
    expect(c.means).toHaveLength(2);
    expect(c.means[0].kg).toBeCloseTo(92.8, 10);
    expect(c.means[1].kg).toBeCloseTo(92.0333, 3);
    expect(c.means[0].y).toBeLessThan(c.means[1].y);
    expect(c.means[0].x2).toBeCloseTo(c.divider, 10);
    expect(c.means[1].x1).toBeCloseTo(c.divider, 10);
    for (const p of c.points) {
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(CHART_H);
    }
  });

  it('has no points without weigh-ins, but keeps the day labels', () => {
    const empty = twoWeekChart([], '2026-09-27', '2026-09-30');
    expect(empty.points).toEqual([]);
    expect(empty.labels).toHaveLength(14);
  });
});
