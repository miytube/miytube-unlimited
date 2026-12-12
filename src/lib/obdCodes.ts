/** Check Engine Codes: pure rules shared by the code search, the report page and tests. */
import { GENERIC_VEHICLE, normalizeObdCode, obdVehicleSlug, slugPart, type ObdSeverity } from '../../supabase/functions/_shared/obdCodes';
import { CAR_MAKES, CAR_MAX_YEAR, CAR_MIN_YEAR, PARTS_RETAILERS, type Vehicle } from './carVehicleInfo';

export * from '../../supabase/functions/_shared/obdCodes';

export const OBD_BASE_PATH = '/codes';

/** The ten codes drivers look up most, shown as one-tap chips. */
export const COMMON_OBD_CODES = [
  { code: 'P0300', label: 'Engine misfire' },
  { code: 'P0420', label: 'Catalytic converter' },
  { code: 'P0171', label: 'Running lean' },
  { code: 'P0455', label: 'Large EVAP leak' },
  { code: 'P0442', label: 'Small EVAP leak' },
  { code: 'P0128', label: 'Thermostat' },
  { code: 'P0113', label: 'Intake air sensor' },
  { code: 'P0507', label: 'High idle' },
  { code: 'P0135', label: 'O2 sensor heater' },
  { code: 'P0700', label: 'Transmission' },
] as const;

export type SeverityTone = 'safe' | 'soon' | 'stop';
export const SEVERITY_META: Record<ObdSeverity, { label: string; tone: SeverityTone; meaning: string }> = {
  Low: { label: 'Safe to Drive', tone: 'safe', meaning: 'You can keep driving. Fix it when convenient.' },
  Moderate: { label: 'Service Soon', tone: 'soon', meaning: 'The car still drives, but book a repair soon to avoid bigger damage.' },
  Critical: { label: 'Stop Driving', tone: 'stop', meaning: 'Stop driving until this is fixed. Continuing can cause serious damage or danger.' },
};

/** The report address for a code, with the vehicle added when one is picked. */
export const obdCodePath = (code: string, vehicle?: Vehicle | null): string =>
  `${OBD_BASE_PATH}/${normalizeObdCode(code)}${vehicle ? `/${obdVehicleSlug(vehicle.year, vehicle.make, vehicle.model)}` : ''}`;

export interface ObdVehicleRef { year: number; make: string; modelSlug: string; slug: string; }

const MAKES_LONGEST_FIRST = [...CAR_MAKES].sort((a, b) => b.length - a.length);

/** Reads "2017-honda-accord" from the address; null means the page should show its not-found state. */
export const parseObdVehicleSlug = (value?: string): ObdVehicleRef | null => {
  const match = /^(\d{4})-([a-z0-9-]+)$/.exec((value ?? '').trim().toLowerCase());
  if (!match) return null;
  const year = Number(match[1]);
  if (year < CAR_MIN_YEAR || year > CAR_MAX_YEAR) return null;
  const make = MAKES_LONGEST_FIRST.find(name => match[2].startsWith(`${slugPart(name)}-`));
  if (!make) return null;
  const modelSlug = match[2].slice(slugPart(make).length + 1);
  if (!modelSlug) return null;
  return { year, make, modelSlug, slug: `${year}-${slugPart(make)}-${modelSlug}` };
};
export const obdCacheSlug = (vehicle: ObdVehicleRef | null): string => vehicle?.slug ?? GENERIC_VEHICLE;

/** Saved steps are a numbered list, one step per line. */
export const parseObdSteps = (markdown?: string | null): string[] =>
  (markdown ?? '').split('\n').map(line => line.replace(/^\s*(\d+[.)]|[-*])\s*/, '').trim()).filter(Boolean);

export interface ObdCause { cause: string; parts: string; }
export const parseObdCauses = (value: unknown): ObdCause[] =>
  (Array.isArray(value) ? value : []).flatMap(entry => {
    const cause = typeof entry?.cause === 'string' ? entry.cause.trim() : '';
    return cause ? [{ cause, parts: typeof entry?.parts === 'string' ? entry.parts.trim() : '' }] : [];
  });

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const names = (text: string, phrase: string) =>
  new RegExp(`(^|[^a-z0-9])${escapeRegExp(phrase.trim().toLowerCase())}([^a-z0-9]|$)`).test(text.toLowerCase());

interface MatchableVideo { title: string; description?: string; tags?: string[]; }

/**
 * Videos for a code: any video that names the code in its title, description or tags comes first,
 * then car repair videos whose title names the part involved.
 */
export const pickCodeVideos = <T extends MatchableVideo>(allVideos: T[], repairVideos: T[], code: string, component?: string | null, limit = 9): T[] => {
  const wanted = normalizeObdCode(code);
  const byCode = allVideos.filter(video => [video.title, video.description ?? '', ...(video.tags ?? [])].some(text => names(text, wanted)));
  const part = (component ?? '').trim();
  const byPart = part.length > 2 ? repairVideos.filter(video => !byCode.includes(video) && names(video.title, part)) : [];
  return [...byCode, ...byPart].slice(0, limit);
};

export interface StoreLink { name: string; url: string; }
const NO_VEHICLE = { year: '', make: '', model: '' } as unknown as Vehicle;
/** The owner's parts stores, in their set order; RockAuto is listed only with a vehicle because its catalogue needs one. */
export const partsStoreLinks = (item: string, vehicle?: Vehicle | null): StoreLink[] =>
  PARTS_RETAILERS.filter(retailer => vehicle || retailer.name !== 'RockAuto')
    .map(retailer => ({ name: retailer.name, url: retailer.url(vehicle ?? NO_VEHICLE, item) }));

/** A tag passed in an upload link, such as ?tag=P0420; anything else is ignored. */
export const parseUploadTag = (value: string | null): string | null =>
  value && /^[A-Za-z0-9][A-Za-z0-9 -]{0,29}$/.test(value.trim()) ? value.trim() : null;
