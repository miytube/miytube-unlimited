import type { Vehicle } from './carVehicleInfo';

export interface RepairVideo {
  id: string;
  local_id: string | null;
  title: string;
  tags: string[] | null;
  user_id: string | null;
  cloud_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  is_youtube_embed: boolean | null;
  youtube_video_id: string | null;
}

const words = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const contains = (text: string, phrase: string) => (` ${words(text)} `).includes(` ${words(phrase)} `);
const repairWatchpages: Record<string, string> = {
  'Wiper blades': 'windshield-wipers-how-to-replacements',
  'Engine air filter': 'air-filters-engine-replacements',
  'Cabin air filter': 'air-filters-cabin-replacements',
};

export function repairWatchpageUrl(repair: string): string | null {
  const slug = repairWatchpages[repair];
  return slug ? `https://miytube.com/c/car-repairs/${slug}` : null;
}

const repairTerms: Record<string, string[]> = {
  'Wiper blades': ['wiper blade', 'wiper blades', 'windshield wiper', 'windscreen wiper'],
  'Engine air filter': ['engine air filter', 'air filter replacement', 'replace air filter'],
  'Cabin air filter': ['cabin air filter', 'cabin filter', 'pollen filter'],
  'Battery replacement': ['battery replacement', 'replace battery', 'battery change', 'change battery'],
  'Bulbs and fuses': ['bulb replacement', 'replace bulb', 'headlight bulb', 'fuse replacement', 'replace fuse'],
  'Oil and filter change': ['oil change', 'oil filter replacement', 'change oil'],
  'Brake pads and rotors': ['brake pads', 'brake pad', 'brake rotors', 'brake rotor'],
  'Spark plugs': ['spark plugs', 'spark plug'],
  'Coolant flush': ['coolant flush', 'coolant change', 'replace coolant', 'radiator flush'],
};

export function repairVideoSource(video: RepairVideo): string | null {
  const source = video.cloud_url || video.video_url;
  if (!source) return null;
  try { return new URL(source).protocol === 'https:' ? source : null; } catch { return null; }
}

export function repairYouTubeId(video: RepairVideo): string | null {
  return video.is_youtube_embed && /^[\w-]{11}$/.test(video.youtube_video_id ?? '') ? video.youtube_video_id : null;
}

export function pickRepairWalkthrough(videos: RepairVideo[], vehicle: Vehicle, repair: string) {
  const candidates = videos.filter(video => {
    const text = [video.title, ...(video.tags ?? [])].join(' ');
    return (repairVideoSource(video) || repairYouTubeId(video)) && contains(text, vehicle.make)
      && (repairTerms[repair] ?? [repair]).some(term => contains(text, term))
      && !(repair === 'Engine air filter' && contains(text, 'cabin'));
  });
  const exact = candidates.find(video => {
    const text = [video.title, ...(video.tags ?? [])].join(' ');
    return contains(text, String(vehicle.year)) && contains(text, vehicle.model);
  });
  const video = exact ?? candidates.find(video => contains([video.title, ...(video.tags ?? [])].join(' '), vehicle.model)) ?? candidates[0];
  return video ? { video, exact: Boolean(exact), watchUrl: `https://miytube.com/watch?v=${encodeURIComponent(video.local_id || video.id)}` } : null;
}