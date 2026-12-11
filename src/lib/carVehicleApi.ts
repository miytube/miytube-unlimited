/** CarVehicleInfo: reads free NHTSA data straight from the browser, with a small saved copy for repeat visits. */
import { uniqueModelNames, type Vehicle } from '@/lib/carVehicleInfo';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

async function cachedJson<T>(key: string, url: string, maxAge: number): Promise<T> {
  const storageKey = `cvi:${key}`;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved && Date.now() - saved.at < maxAge) return saved.data as T;
  } catch { /* unreadable copy: fetch again */ }
  const data = (await nhtsaJson(url)) as T;
  try { localStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), data })); } catch { /* storage full or blocked */ }
  return data;
}

/** NHTSA answers "nothing on file" with status 400 and a valid empty result, so that is not a failure. */
async function nhtsaJson(url: string): Promise<Record<string, unknown>> {
  const response = await fetch(url);
  const body = await response.json().catch(() => null);
  const count = body ? Number(body.Count ?? body.count) : NaN;
  if (response.ok || (response.status === 400 && count === 0)) {
    if (!body) throw new Error('NHTSA returned an unreadable answer');
    return body;
  }
  throw new Error(`NHTSA request failed (${response.status})`);
}

const VPIC = 'https://vpic.nhtsa.dot.gov/api/vehicles';
const NHTSA = 'https://api.nhtsa.gov';
const slug = (value: string) => value.trim().toLowerCase();

export async function fetchModels(year: number, make: string): Promise<string[]> {
  const types = ['car', 'mpv', 'truck'];
  const lists = await Promise.all(types.map(type =>
    cachedJson<{ Results: { Model_Name: string }[] }>(
      `models:${year}:${slug(make)}:${type}`,
      `${VPIC}/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}/vehicletype/${type}?format=json`,
      WEEK,
    )));
  return uniqueModelNames(lists.flatMap(list => (list.Results ?? []).map(row => row.Model_Name)));
}

export type VinDecode = Record<string, string>;
export async function decodeVin(vin: string): Promise<VinDecode> {
  const data = await cachedJson<{ Results: VinDecode[] }>(`vin:${vin}`, `${VPIC}/DecodeVinValues/${vin}?format=json`, WEEK);
  const row = data.Results?.[0];
  if (!row) throw new Error('NHTSA returned no result for this VIN');
  return row;
}

export interface Recall {
  NHTSACampaignNumber: string; Component: string; Summary: string; Consequence: string; Remedy: string;
  ReportReceivedDate: string; parkIt: boolean; parkOutSide: boolean;
}
const vehicleQuery = (v: Vehicle) => `make=${encodeURIComponent(v.make)}&model=${encodeURIComponent(v.model)}&modelYear=${v.year}`;
const vehicleKey = (v: Vehicle) => `${v.year}:${slug(v.make)}:${slug(v.model)}`;

export async function fetchRecalls(vehicle: Vehicle): Promise<Recall[]> {
  const data = await cachedJson<{ results?: Recall[] }>(`recalls:${vehicleKey(vehicle)}`, `${NHTSA}/recalls/recallsByVehicle?${vehicleQuery(vehicle)}`, DAY);
  return data.results ?? [];
}

export async function fetchComplaintCount(vehicle: Vehicle): Promise<number> {
  const storageKey = `cvi:complaints:${vehicleKey(vehicle)}`;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved && Date.now() - saved.at < DAY) return saved.data as number;
  } catch { /* fetch again */ }
  const data = await nhtsaJson(`${NHTSA}/complaints/complaintsByVehicle?${vehicleQuery(vehicle)}`);
  const count = Number(data.count ?? 0);
  try { localStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), data: count })); } catch { /* ignore */ }
  return count;
}

export interface SafetyRating { description: string; overall: string; front: string; side: string; rollover: string; }
export async function fetchSafetyRatings(vehicle: Vehicle): Promise<SafetyRating[]> {
  const list = await cachedJson<{ Results?: { VehicleDescription: string; VehicleId: number }[] }>(
    `ratings:${vehicleKey(vehicle)}`,
    `${NHTSA}/SafetyRatings/modelyear/${vehicle.year}/make/${encodeURIComponent(vehicle.make)}/model/${encodeURIComponent(vehicle.model)}`,
    WEEK,
  );
  const variants = (list.Results ?? []).slice(0, 4);
  const details = await Promise.all(variants.map(variant =>
    cachedJson<{ Results?: Record<string, string>[] }>(`rating:${variant.VehicleId}`, `${NHTSA}/SafetyRatings/VehicleId/${variant.VehicleId}`, WEEK)));
  return variants.map((variant, index) => {
    const row = details[index].Results?.[0] ?? {};
    return {
      description: variant.VehicleDescription,
      overall: row.OverallRating ?? 'Not Rated',
      front: row.OverallFrontCrashRating ?? 'Not Rated',
      side: row.OverallSideCrashRating ?? 'Not Rated',
      rollover: row.RolloverRating ?? 'Not Rated',
    };
  });
}
