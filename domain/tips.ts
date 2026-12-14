export interface TipState {
  starred: string[];
}

export const EMPTY_TIP_STATE: TipState = { starred: [] };

export function toggleStar(state: TipState, id: string): TipState {
  const starred = state.starred.includes(id) ? state.starred.filter((s) => s !== id) : [...state.starred, id];
  return { ...state, starred };
}

export function videoPlatform(url: string): string {
  let host: string;
  try {
    host = new URL(url).hostname.replace(/^www\.|^m\./, '');
  } catch {
    return '';
  }
  if (host.endsWith('instagram.com')) return 'Instagram';
  if (host.endsWith('youtube.com') || host === 'youtu.be') return 'YouTube';
  if (host.endsWith('tiktok.com')) return 'TikTok';
  if (host.endsWith('facebook.com') || host === 'fb.watch') return 'Facebook';
  return host;
}
