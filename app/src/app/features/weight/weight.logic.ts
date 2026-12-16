import {
  addDays,
  currentWeight,
  dateRange,
  eta,
  meanWeight,
  reportGap,
  trendSeries,
  weekStart,
  weeklyWeights,
  weightMilestones,
  type DayEnergy,
  type Goal,
  type ReportGap,
  type WeekWeight,
  type WeighIn,
  type WeightMilestones,
} from '../../domain';
import { dayLetter, fmt, shortDate } from '../../shared/format';

export const CHART_W = 300;
export const CHART_H = 150;
const PLOT = { left: 34, right: CHART_W - 10, top: 26, bottom: 118 };

export interface ChartPoint {
  x: number;
  y: number;
  kg: number;
  /** The slot's date. */
  key: string;
  label: string;
  /** The day's weight above the point; only on the chosen week. */
  note: string | null;
  current: boolean;
  /** On the week before the chosen one: drawn muted. */
  before: boolean;
}

export interface WeekMean {
  x1: number;
  x2: number;
  y: number;
  kg: number;
  before: boolean;
}

export interface LineChart {
  points: ChartPoint[];
  /** SVG polyline `points` strings: one per week through its weigh-ins. */
  lines: string[];
  ticks: { y: number; kg: number }[];
  /** A day letter under every slot. */
  labels: { x: number; text: string; current: boolean; before: boolean }[];
  /** Each week's mean as a dashed line over its own days. */
  means: WeekMean[];
  /** Where the chosen week starts: a divider between the two weeks. */
  divider: number;
}

export interface WeightView {
  thisWeek: WeekWeight;
  /** The week on screen (this week by default) and the one before it. */
  week: WeekWeight;
  previous: WeekWeight | null;
  canGoBack: boolean;
  canGoForward: boolean;
  currentKg: number | null;
  startKg: number;
  targetKg: number;
  lostKg: number | null;
  leftKg: number | null;
  /** 0..1 of the way from the start weight to the target. */
  progress: number;
  chart: LineChart;
  days: { date: string; kg: number | null }[];
  eta: string | null;
  gap: ReportGap | null;
  milestones: WeightMilestones;
  /** Ticks on the progress bar at every milestone before the target, as % of the way. */
  ticks: { pct: number; reached: boolean }[];
}

export function weekTitle(start: string, thisWeekStart: string): string {
  return start === thisWeekStart ? 'השבוע' : `שבוע ${shortDate(start)}`;
}

/** §21: the chosen week and the week before it, day by day (14 slots), each week's mean as a dashed line. */
export function twoWeekChart(weighIns: WeighIn[], start: string, today: string): LineChart {
  const from = addDays(start, -7);
  const end = addDays(start, 6);
  const kgByDate = new Map(weighIns.map((w) => [w.date, w.kg]));
  const dates = dateRange(from, end);
  const slot = (PLOT.right - PLOT.left) / (dates.length - 1);
  const x = (i: number) => PLOT.left + i * slot;
  const means = [
    { from: 0, first: from, last: addDays(start, -1) },
    { from: 7, first: start, last: end < today ? end : today },
  ].flatMap((w) => {
    const kg = meanWeight(weighIns, w.first, w.last);
    return kg === null ? [] : [{ i: w.from, kg, before: w.from === 0 }];
  });
  const kgs = [...dates.flatMap((d) => (kgByDate.has(d) ? [kgByDate.get(d)!] : [])), ...means.map((m) => m.kg)];
  const labels = dates.map((d, i) => ({ x: x(i), text: dayLetter(d), current: d === today, before: i < 7 }));
  const divider = (x(6) + x(7)) / 2;
  if (kgs.length === 0) return { points: [], lines: [], ticks: [], labels, means: [], divider };
  const max = Math.max(...kgs);
  const min = Math.min(...kgs);
  const mid = (max + min) / 2;
  const half = Math.max(0.5, (max - min) / 2) + 0.2;
  const hi = mid + half;
  const lo = mid - half;
  const y = (kg: number) => PLOT.top + ((hi - kg) / (hi - lo)) * (PLOT.bottom - PLOT.top);

  const points: ChartPoint[] = dates.flatMap((date, i) => {
    const kg = kgByDate.get(date);
    if (kg === undefined) return [];
    const before = i < 7;
    return [{ x: x(i), y: y(kg), kg, key: date, label: dayLetter(date), note: before ? null : fmt(kg, 1), current: date === today, before }];
  });
  // One line per week through its weigh-ins; the two weeks are not joined.
  const lines = [true, false]
    .map((before) => points.filter((p) => p.before === before))
    .filter((run) => run.length > 1)
    .map((run) => run.map((p) => `${p.x},${p.y}`).join(' '));
  return {
    points,
    lines,
    ticks: [hi, mid, lo].map((kg) => ({ kg, y: y(kg) })),
    labels,
    means: means.map((m) => ({ x1: x(m.i) - slot / 2, x2: x(m.i + 6) + slot / 2, y: y(m.kg), kg: m.kg, before: m.before })),
    divider,
  };
}

export function weightView(input: {
  today: string;
  goal: Goal;
  weighIns: WeighIn[];
  energy: DayEnergy[];
  lowDayThresholdKcal: number;
  /** Start of the week on screen; omitted for this week. */
  week?: string | null;
}): WeightView {
  const { today, goal, weighIns } = input;
  const thisStart = weekStart(today);
  const from = goal.startDate < today ? goal.startDate : today;
  const weeks = weeklyWeights(weighIns, from, today);
  const index = Math.max(0, weeks.findIndex((w) => w.start === (input.week ?? thisStart)));
  const daysStart = weeks[index].start;
  const daysEnd = addDays(daysStart, 6);
  const currentKg = currentWeight(weighIns, from, today);
  const span = goal.startWeightKg - goal.targetWeightKg;
  const lostKg = currentKg === null ? null : goal.startWeightKg - currentKg;
  const kgByDate = new Map(weighIns.map((w) => [w.date, w.kg]));
  const series = trendSeries(weighIns, today);
  const milestones = weightMilestones(goal, weighIns, today);
  const ticks = span <= 0 ? [] : milestones.milestones.slice(0, -1).map((kg) => ({
    pct: (kg / span) * 100,
    reached: milestones.reachedKg !== null && kg <= milestones.reachedKg,
  }));
  return {
    thisWeek: weeks.at(-1)!,
    week: weeks[index],
    previous: weeks[index - 1] ?? null,
    canGoBack: index > 0,
    canGoForward: index < weeks.length - 1,
    currentKg,
    startKg: goal.startWeightKg,
    targetKg: goal.targetWeightKg,
    lostKg,
    leftKg: currentKg === null ? null : Math.max(0, currentKg - goal.targetWeightKg),
    progress: lostKg === null || span <= 0 ? 0 : Math.min(1, Math.max(0, lostKg / span)),
    chart: twoWeekChart(weighIns, daysStart, today),
    days: dateRange(daysStart, daysEnd < today ? daysEnd : today).map((date) => ({ date, kg: kgByDate.get(date) ?? null })),
    eta: eta(series, goal, today),
    gap: reportGap({ today, goal, energy: input.energy, series, lowDayThresholdKcal: input.lowDayThresholdKcal }),
    milestones,
    ticks,
  };
}
