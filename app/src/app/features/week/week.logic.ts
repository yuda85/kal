import {
  addDays,
  dateRange,
  ENTRY_WINDOW_DAYS,
  STEPS_GOAL,
  stepsTier,
  summarizeMonth,
  summarizeWeek,
  type DaySummary,
  type MonthInput,
  type MonthSummary,
  type StepsTier,
  type WeekInput,
  type WeekSummary,
} from '../../domain';
import { dayLetter, fmt, shortDate } from '../../shared/format';

export type MissingInput = 'steps' | 'weight';

export interface WeekRow {
  date: string;
  label: string;
  workouts: { type: string; kcal: number }[];
  /** null on a finished day without logged food, and so is the net. */
  inKcal: number | null;
  outKcal: number;
  /** Entered steps; null when the day only has the default. */
  steps: number | null;
  /** That day's real weigh-in. */
  kg: number | null;
  net: number | null;
  unlogged: boolean;
  /** What a finished day still lacks (steps, a real weigh-in), so the owner can send it later. */
  missing: MissingInput[];
}

export const STEPS_W = 300;
export const STEPS_H = 150;
export const STEPS_BOTTOM = 118;
/** Room above the tallest bar for its count and a great day's sparkle. */
const STEPS_TOP = 30;
const STEPS_LEFT = 10;
const MISSING_STUB = 14;

export interface StepSlot {
  x: number;
  label: string;
  /** Today: its steps are still coming in. */
  current: boolean;
  /** bar: entered steps · missing: a finished day without steps · empty: today without steps, the future, before the goal. */
  kind: 'bar' | 'missing' | 'empty';
  /** A bar's grade against the steps goal. */
  tier: StepsTier | null;
  y: number;
  height: number;
  note: string | null;
}

export interface StepsChart {
  slots: StepSlot[];
  /** The week's mean (finished days with entered steps) as a line. */
  mean: { y: number; steps: number } | null;
  /** The steps goal as a line; the scale always reaches it. */
  goal: { y: number; steps: number };
}

export interface WeekView {
  summary: WeekSummary;
  steps: StepsChart;
  rows: WeekRow[];
  labels: string[];
  inKcal: (number | null)[];
  outKcal: (number | null)[];
  unloggedIdx: number[];
}

function rowOf(d: DaySummary, finished: boolean, kg: number | null): WeekRow {
  const missing: MissingInput[] = [];
  if (finished && d.expenditure.stepsSource === 'default') missing.push('steps');
  if (finished && !d.weighedIn) missing.push('weight');
  return {
    date: d.date,
    label: `${dayLetter(d.date)} ${shortDate(d.date)}`,
    workouts: d.expenditure.workouts.map((w) => ({ type: w.type, kcal: w.kcal })),
    inKcal: d.unlogged ? null : d.intake.kcal,
    outKcal: d.expenditure.out,
    steps: d.expenditure.stepsSource === 'default' ? null : d.expenditure.steps,
    kg,
    net: d.unlogged ? null : d.intake.kcal - d.expenditure.out,
    unlogged: d.unlogged,
    missing,
  };
}

function stepsChart(summary: WeekSummary, today: string, goalStart: string): StepsChart {
  const byDate = new Map(summary.days.map((d) => [d.date, d]));
  const entered = (date: string): number | null => {
    const d = byDate.get(date);
    return d && d.expenditure.stepsSource !== 'default' ? d.expenditure.steps : null;
  };
  const dates = dateRange(summary.start, summary.end);
  const max = Math.max(STEPS_GOAL, ...dates.flatMap((d) => entered(d) ?? []));
  const y = (steps: number) => STEPS_BOTTOM - (steps / max) * (STEPS_BOTTOM - STEPS_TOP);
  const slot = (STEPS_W - 2 * STEPS_LEFT) / 7;
  const slots = dates.map((date, i): StepSlot => {
    const base = { x: STEPS_LEFT + slot * (i + 0.5), label: dayLetter(date), current: date === today };
    const steps = entered(date);
    if (steps !== null) return { ...base, kind: 'bar', tier: stepsTier(steps), y: y(steps), height: STEPS_BOTTOM - y(steps), note: fmt(steps) };
    if (date < today && date >= goalStart) return { ...base, kind: 'missing', tier: null, y: STEPS_BOTTOM - MISSING_STUB, height: MISSING_STUB, note: 'לא הוזן' };
    return { ...base, kind: 'empty', tier: null, y: STEPS_BOTTOM, height: 0, note: null };
  });
  return {
    slots,
    mean: summary.avgSteps === null ? null : { steps: summary.avgSteps, y: y(summary.avgSteps) },
    goal: { steps: STEPS_GOAL, y: y(STEPS_GOAL) },
  };
}

/** Entries older than the loaded window are not in memory, so older weeks would look empty. */
export function canGoBack(weekStartDate: string, today: string): boolean {
  return addDays(weekStartDate, -7) >= addDays(today, -ENTRY_WINDOW_DAYS);
}

export function weekView(input: WeekInput): WeekView {
  const summary = summarizeWeek(input);
  const dates = dateRange(summary.start, summary.end);
  const byDate = new Map(summary.days.map((d) => [d.date, d]));
  const kgByDate = new Map(input.weighIns.map((w) => [w.date, w.kg]));
  return {
    summary,
    steps: stepsChart(summary, input.today, input.goal.startDate),
    rows: summary.days.map((d) => rowOf(d, d.date < input.today && d.date >= input.goal.startDate, kgByDate.get(d.date) ?? null)),
    labels: dates.map((d) => `${dayLetter(d)} ${shortDate(d)}`),
    inKcal: dates.map((date) => {
      const d = byDate.get(date);
      return d && !d.unlogged ? d.intake.kcal : null;
    }),
    outKcal: dates.map((d) => byDate.get(d)?.expenditure.out ?? null),
    unloggedIdx: dates.flatMap((d, i) => (byDate.get(d)?.unlogged ? [i] : [])),
  };
}

const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

export interface MonthCell {
  date: string;
  day: number;
  types: string[];
  status: 'deficit' | 'surplus' | 'unlogged' | 'today' | 'future' | 'before';
}

export interface MonthView {
  summary: MonthSummary;
  label: string;
  cells: (MonthCell | null)[];
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

/** Only offer a month whose first day is inside the loaded entry window; otherwise unloaded days would look unlogged. */
export function canGoBackMonth(month: string, today: string): boolean {
  return `${shiftMonth(month, -1)}-01` >= addDays(today, -ENTRY_WINDOW_DAYS);
}

export function monthView(input: MonthInput): MonthView {
  const summary = summarizeMonth(input);
  const byDate = new Map(summary.days.map((d) => [d.date, d]));
  const lead = new Date(`${summary.start}T12:00:00Z`).getUTCDay();
  const cells = dateRange(summary.start, summary.end).map((date): MonthCell => {
    const d = byDate.get(date);
    const base = { date, day: Number(date.slice(8)), types: d ? d.expenditure.workouts.map((w) => w.type) : [] };
    if (date > input.today) return { ...base, status: 'future' };
    if (date === input.today) return { ...base, status: 'today' };
    if (date < input.goal.startDate) return { ...base, status: 'before' };
    if (d!.unlogged) return { ...base, status: 'unlogged' };
    return { ...base, status: d!.intake.kcal <= d!.expenditure.out ? 'deficit' : 'surplus' };
  });
  const [y, m] = input.month.split('-').map(Number);
  return { summary, label: `${MONTHS[m - 1]} ${y}`, cells: [...Array.from({ length: lead }, () => null), ...cells] };
}
