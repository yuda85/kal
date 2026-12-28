import type { Profile } from './types.ts';

/** BMR × 1.2: the usual estimate for a desk day (digestion and daily movement). */
export const DEFAULT_BASE_FACTOR = 1.2;

export interface Settings {
  defaultSteps: number;
  /** A day's burn without walking or training, as a multiple of BMR (digestion and daily movement). */
  baseFactor: number;
}

export function settingsOf(profile: Pick<Profile, 'settings'>): Settings {
  const s: Partial<Settings> = profile.settings ?? {};
  return {
    defaultSteps: s.defaultSteps ?? 3500,
    baseFactor: s.baseFactor ?? DEFAULT_BASE_FACTOR,
  };
}
