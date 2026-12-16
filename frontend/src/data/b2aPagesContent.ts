import { Ambassador } from '../types';

const FALLBACK_LOCAL_AVATARS: Record<string, string> = {
  'AMB-LOTUSLIFE': '/images/ambassadors/amb-lotuslife.jpg',
  'AMB-SENVIET': '/images/ambassadors/amb-senviet.jpg',
  'AMB-UEHGREEN': '/images/ambassadors/amb-uehgreen.jpg',
};

const LEGACY_SEEDED_UNSPLASH_MARKERS = [
  'photo-1529156069898-49953e39b3ac',
  'photo-1544005313-94ddf0286df2',
  'photo-1507003211169-0a1dd7228f2d',
];

/**
 * Resolves ambassador avatar from DB. Honors any custom DB avatarUrl (including newly saved Unsplash/custom URLs);
 * falls back to local Vietnamese portraits only when DB is empty or still holds old generic seeded markers.
 */
export function resolveAmbassadorAvatar(
  ambassador: Pick<Ambassador, 'code'> & { avatarUrl?: string | null }
): string {
  const raw = ambassador.avatarUrl?.trim() ?? '';
  const isLegacyPlaceholder =
    !raw || LEGACY_SEEDED_UNSPLASH_MARKERS.some((marker) => raw.includes(marker));
  if (!isLegacyPlaceholder) {
    return raw;
  }
  return FALLBACK_LOCAL_AVATARS[ambassador.code] ?? raw;
}
