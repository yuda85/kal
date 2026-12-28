import { bmr } from './bmr.ts';
import { addDays, dateRange, daysBetween, weekStart } from './dates.ts';
import { expenditure, type Expenditure } from './expenditure.ts';
import { plannedWeight } from './plan.ts';
import { settingsOf } from './settings.ts';
import { dailyTarget, KCAL_PER_KG, macroTargets, typicalTarget } from './targets.ts';
import { trendOn, trendSeries } from './trend.ts';
import { weightChange } from './weekly.ts';
import type { Day, Entry, Goal, Profile, Range, WeighIn } from './types.ts';

export type MacroKey = 'kcal' | 'protein' | 'carbs' | 'fat';

export interface Warning {
  code: 'over_max' | 'below_bmr';
  macro?: MacroKey;
  value: number;
  limit: number;
}

export interface Intake {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  kcalWithoutMacros: number;
}

export interface MacroLine {
  value: number;
  target: number;
  min: number | null;
  max: number | null;
}

export interface DaySummary {
  date: string;
  entries: Entry[];
  intake: Intake;
  expenditure: Expenditure;
  trendKg: number;
  deficitKcal: number;
  targetKcal: number;
  remainingKcal: number;
  macros: Record<MacroKey, MacroLine>;
  warnings: Warning[];
  imputed: boolean;
  countedKcal: number;
  /** A real weigh-in that day (a carried weight does not count). */
  weighedIn: boolean;
}

export interface DayInput {
  date: string;
  entries: Entry[];
  day?: Day;
  profile: Profile;
  goal: Goal;
  weighIns: WeighIn[];
  today?: string;
}

const MACRO_KEYS: MacroKey[] = ['kcal', 'protein', 'carbs', 'fat'];

export function sumIntake(entries: Entry[]): Intake {
  const t: Intake = { kcal: 0, protein: 0, carbs: 0, fat: 0, kcalWithoutMacros: 0 };
  for (const e of entries) {
    t.kcal += e.kcal;
    t.protein += e.protein ?? 0;
    t.carbs += e.carbs ?? 0;
    t.fat += e.fat ?? 0;
    if (e.protein === null && e.carbs === null && e.fat === null) t.kcalWithoutMacros += e.kcal;
  }
  return t;
}

function line(value: number, target: number, range: Range | undefined): MacroLine {
  return { value, target, min: range?.min ?? null, max: range?.max ?? null };
}

export function summarizeDay(input: DayInput): DaySummary {
  const { date, profile, goal } = input;
  const settings = settingsOf(profile);
  const entries = input.entries.filter((e) => e.date === date).sort((a, b) => a.time.localeCompare(b.time));
  const trendKg = trendOn(trendSeries(input.weighIns, date), date) ?? goal.startWeightKg;
  const bmrKcal = bmr(profile, trendKg, date);
  const exp = expenditure(input.day, {
    weightKg: trendKg,
    heightCm: profile.heightCm,
    bmrKcal,
    defaultSteps: settings.defaultSteps,
    baseFactor: settings.baseFactor,
  });
  const c = profile.constraints;
  const targetKcal = dailyTarget(exp.out, goal.dailyDeficitKcal, c);
  const intake = sumIntake(entries);
  const targets = macroTargets(trendKg, targetKcal, c);
  const macros: Record<MacroKey, MacroLine> = {
    kcal: line(intake.kcal, targetKcal, c.kcal),
    protein: line(intake.protein, targets.protein, c.protein),
    carbs: line(intake.carbs, targets.carbs, c.carbs),
    fat: line(intake.fat, targets.fat, c.fat),
  };
  const warnings: Warning[] = [];
  for (const key of MACRO_KEYS) {
    const m = macros[key];
    if (m.max !== null && m.value > m.max) warnings.push({ code: 'over_max', macro: key, value: m.value, limit: m.max });
  }
  // Judge the goal on a typical day (default steps, no workout), not on the partial day.
  const typical = typicalTarget(bmrKcal, settings.baseFactor, goal.dailyDeficitKcal, {});
  if (typical < 0.75 * bmrKcal) warnings.push({ code: 'below_bmr', value: typical, limit: bmrKcal });
  // A finished day without enough food counts as the missing-day penalty.
  const imputed =
    input.today !== undefined && date < input.today && date >= goal.startDate && intake.kcal < settings.lowDayThresholdKcal;
  return {
    date,
    entries,
    intake,
    expenditure: exp,
    trendKg,
    deficitKcal: goal.dailyDeficitKcal,
    targetKcal,
    remainingKcal: targetKcal - intake.kcal,
    imputed,
    countedKcal: imputed ? settings.missingDayKcal : intake.kcal,
    weighedIn: input.weighIns.some((w) => w.date === date),
    macros,
    warnings,
  };
}

export interface RangeInput {
  today: string;
  entries: Entry[];
  days: Day[];
  profile: Profile;
  goal: Goal;
  weighIns: WeighIn[];
}

export interface RangeSummary {
  start: string;
  end: string;
  days: DaySummary[];
  daysLogged: number;
  imputedDays: number;
  avgInKcal: number | null;
  avgOutKcal: number | null;
  avgDeficitKcal: number | null;
  /** §21: sum of (out − counted) over the finished days; null without one. */
  totalDeficitKcal: number | null;
  /** §21: the weight change that total deficit predicts (−total / 7700). */
  expectedChangeKg: number | null;
  avgProtein: number | null;
  /** Mean steps of the finished days with entered steps (default steps and today never count). */
  avgSteps: number | null;
  stepsDays: number;
  workoutsCount: number;
  weightChangeKg: number | null;
  weightDeficitKcal: number | null;
}

function average(values: number[]): number | null {
  return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
}

function summarizeRange(start: string, end: string, input: RangeInput): RangeSummary {
  const dayByDate = new Map(input.days.map((d) => [d.date, d]));
  const dates = dateRange(start, end).filter((d) => d <= input.today);
  const days = dates.map((date) =>
    summarizeDay({
      date,
      today: input.today,
      entries: input.entries,
      day: dayByDate.get(date),
      profile: input.profile,
      goal: input.goal,
      weighIns: input.weighIns,
    }),
  );
  const finished = days.filter((d) => d.date < input.today && d.date >= input.goal.startDate);
  const logged = finished.filter((d) => !d.imputed);
  const stepped = finished.filter((d) => d.expenditure.stepsSource !== 'default');
  // Mean of real weigh-ins vs the previous range of the same length (§16); the trend stays for status and ETA.
  const weightChangeKg = weightChange(input.weighIns, start, end, input.today);
  const length = daysBetween(start, end) + 1;
  const deficits = finished.map((d) => d.expenditure.out - d.countedKcal);
  const totalDeficitKcal = deficits.length === 0 ? null : deficits.reduce((a, b) => a + b, 0);
  return {
    start,
    end,
    days,
    daysLogged: logged.length,
    imputedDays: finished.length - logged.length,
    avgInKcal: average(finished.map((d) => d.countedKcal)),
    avgOutKcal: average(finished.map((d) => d.expenditure.out)),
    avgDeficitKcal: average(deficits),
    totalDeficitKcal,
    expectedChangeKg: totalDeficitKcal === null ? null : -totalDeficitKcal / KCAL_PER_KG,
    avgProtein: average(logged.map((d) => d.intake.protein)),
    avgSteps: average(stepped.map((d) => d.expenditure.steps)),
    stepsDays: stepped.length,
    workoutsCount: days.reduce((n, d) => n + d.expenditure.workouts.length, 0),
    weightChangeKg,
    weightDeficitKcal: weightChangeKg === null ? null : (-weightChangeKg * KCAL_PER_KG) / length,
  };
}

export interface WeekInput extends RangeInput {
  date: string;
}

export interface WeekSummary extends RangeSummary {
  targetDeficitKcal: number;
  plannedChangeKg: number;
}

export function summarizeWeek(input: WeekInput): WeekSummary {
  const start = weekStart(input.date);
  const range = summarizeRange(start, addDays(start, 6), input);
  const lastDate = range.days.at(-1)?.date ?? start;
  return {
    ...range,
    targetDeficitKcal: input.goal.dailyDeficitKcal,
    plannedChangeKg: plannedWeight(input.goal, lastDate) - plannedWeight(input.goal, addDays(start, -1)),
  };
}

/**
 * §22: mean counted intake from the range's first day to today, today included (Monday averages Sunday and Monday).
 * Days before the goal start do not count; a finished day without enough food counts as the penalty, like everywhere else.
 */
export function intakeSoFar(range: RangeSummary, goalStart: string): { avgKcal: number; days: number } | null {
  const days = range.days.filter((d) => d.date >= goalStart);
  return days.length === 0 ? null : { avgKcal: days.reduce((sum, d) => sum + d.countedKcal, 0) / days.length, days: days.length };
}

export interface MonthInput extends RangeInput {
  month: string;
}

export interface MonthSummary extends RangeSummary {
  month: string;
  workoutsPerWeek: number | null;
}

export function monthEnd(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

export function summarizeMonth(input: MonthInput): MonthSummary {
  const range = summarizeRange(`${input.month}-01`, monthEnd(input.month), input);
  const elapsed = range.days.length;
  return { ...range, month: input.month, workoutsPerWeek: elapsed === 0 ? null : (range.workoutsCount * 7) / elapsed };
}
