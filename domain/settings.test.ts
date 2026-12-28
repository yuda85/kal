import { describe, expect, it } from 'vitest';
import { settingsOf } from './settings.ts';

describe('settingsOf', () => {
  it('fills defaults, ignoring the penalty fields older profiles still store', () => {
    const stored = { lowDayThresholdKcal: 800, missingDayKcal: 3200 };
    expect(settingsOf({ settings: stored as never })).toEqual({ defaultSteps: 3500, baseFactor: 1.2 });
  });

  it('keeps stored values', () => {
    expect(settingsOf({ settings: { defaultSteps: 4000, baseFactor: 1.3 } })).toEqual({ defaultSteps: 4000, baseFactor: 1.3 });
  });

  it('survives a profile without settings', () => {
    expect(settingsOf({} as never).defaultSteps).toBe(3500);
  });
});
