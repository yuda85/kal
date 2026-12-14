import { describe, expect, it } from 'vitest';
import { TIP_TOPICS, TIPS } from './tips-data.ts';
import { EMPTY_TIP_STATE, toggleStar, videoPlatform } from './tips.ts';

describe('tips data', () => {
  it('has 50 tips with unique ids, every topic covered', () => {
    expect(TIPS).toHaveLength(50);
    expect(new Set(TIPS.map((t) => t.id)).size).toBe(50);
    for (const topic of TIP_TOPICS) expect(TIPS.some((t) => t.topic === topic)).toBe(true);
  });
});

describe('stars and videos', () => {
  it('toggles a star', () => {
    const on = toggleStar(EMPTY_TIP_STATE, 'sauce-side');
    expect(on.starred).toEqual(['sauce-side']);
    expect(toggleStar(on, 'sauce-side').starred).toEqual([]);
  });

  it('names the video platform', () => {
    expect(videoPlatform('https://www.instagram.com/reel/abc/')).toBe('Instagram');
    expect(videoPlatform('https://youtu.be/xyz')).toBe('YouTube');
    expect(videoPlatform('https://m.youtube.com/shorts/xyz')).toBe('YouTube');
    expect(videoPlatform('https://vm.tiktok.com/abc')).toBe('TikTok');
    expect(videoPlatform('https://example.org/v')).toBe('example.org');
    expect(videoPlatform('not a url')).toBe('');
  });
});
