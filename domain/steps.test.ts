import { describe, expect, it } from 'vitest';
import { STEPS_GOAL, stepsTier, weekStepsAverage } from './steps.ts';

describe('stepsTier', () => {
  it('grades a day against the 10,000-step goal', () => {
    expect(STEPS_GOAL).toBe(10000);
    expect(stepsTier(0)).toBe('low');
    expect(stepsTier(4499)).toBe('low');
    expect(stepsTier(4500)).toBe('mid');
    expect(stepsTier(9999)).toBe('mid');
    expect(stepsTier(10000)).toBe('goal');
    expect(stepsTier(13000)).toBe('goal');
    expect(stepsTier(13001)).toBe('great');
  });
});

describe('weekStepsAverage', () => {
  const days = [
    { date: '2026-12-13', manual: { steps: 9721 } },
    { date: '2026-12-14', garmin: { steps: 6279, workouts: [] } },
    { date: '2026-12-15' },
  ];

  it('averages the days from Sunday to today that have steps entered, today included', () => {
    expect(weekStepsAverage(days, '2026-12-14')).toEqual({ avg: 8000, days: 2 });
  });

  it('leaves out days without entered steps and days after today', () => {
    expect(weekStepsAverage(days, '2026-12-13')).toEqual({ avg: 9721, days: 1 });
    expect(weekStepsAverage([...days, { date: '2026-12-16', manual: { steps: 20000 } }], '2026-12-15')).toEqual({ avg: 8000, days: 2 });
  });

  it('ignores last week and is null without entered steps', () => {
    expect(weekStepsAverage([{ date: '2026-12-12', manual: { steps: 9000 } }], '2026-12-14')).toBeNull();
    expect(weekStepsAverage([], '2026-12-14')).toBeNull();
  });
});
