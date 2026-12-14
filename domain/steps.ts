import { weekStart } from './dates.ts';
import { enteredSteps } from './expenditure.ts';
import type { Day } from './types.ts';

/** The owner's daily steps goal. Separate from `defaultSteps` (3,500), the base a day burns without entered steps. */
export const STEPS_GOAL = 10000;
export const STEPS_LOW = 4500;
export const STEPS_GREAT = 13000;

export type StepsTier = 'low' | 'mid' | 'goal' | 'great';

/** Grades a day's steps against the steps goal only; it says nothing about weight progress. */
export function stepsTier(steps: number): StepsTier {
  if (steps < STEPS_LOW) return 'low';
  if (steps < STEPS_GOAL) return 'mid';
  return steps > STEPS_GREAT ? 'great' : 'goal';
}

/** §20: mean steps from Sunday to today (today included) over the days with steps entered; null when none. */
export function weekStepsAverage(days: Day[], today: string): { avg: number; days: number } | null {
  const from = weekStart(today);
  const steps = days.flatMap((d) => {
    const s = d.date >= from && d.date <= today ? enteredSteps(d) : null;
    return s === null ? [] : [s];
  });
  return steps.length === 0 ? null : { avg: steps.reduce((a, b) => a + b, 0) / steps.length, days: steps.length };
}
