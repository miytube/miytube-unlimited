/** CarVehicleInfo: pure helpers shared by the lookup page, the vehicle guide and tests. */

export const CAR_MIN_YEAR = 1990;
export const CAR_MAX_YEAR = 2027;
export const CAR_BASE_PATH = '/car-vehicle-info';
/** Every category a car repair video can be saved under, current and legacy. */
export const CAR_REPAIR_CATEGORIES = ['car-repairs', 'cars-repairs', 'cars-repairs-major', 'cars-repairs-minor', 'cars-repairs-hacks', 'cars-repairs-maintenance'];

export const CAR_MAKES = [
  'Acura', 'Alfa Romeo', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler',
  'Daewoo', 'Dodge', 'Ferrari', 'Fiat', 'Ford', 'Genesis', 'Geo', 'GMC', 'Honda', 'Hummer', 'Hyundai', 'Infiniti',
  'Isuzu', 'Jaguar', 'Jeep', 'Kia', 'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Lotus', 'Lucid', 'Maserati',
  'Mazda', 'McLaren', 'Mercedes-Benz', 'Mercury', 'MINI', 'Mitsubishi', 'Nissan', 'Oldsmobile', 'Plymouth',
  'Polestar', 'Pontiac', 'Porsche', 'Ram', 'Rivian', 'Rolls-Royce', 'Saab', 'Saturn', 'Scion', 'Smart', 'Subaru',
  'Suzuki', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo',
] as const;

export const CAR_TABS = ['specs', 'fluids', 'repair', 'tires', 'safety', 'shops'] as const;
export type CarTab = (typeof CAR_TABS)[number];
const isCarTab = (value: string | null | undefined): value is CarTab => (CAR_TABS as readonly string[]).includes(value ?? '');
/** An unknown or missing tab opens `fallback`. */
export const parseCarTab = (value: string | null, fallback: CarTab = 'repair'): CarTab => (isCarTab(value) ? value : fallback);
/** The topic a visitor picked on the lookup page, or null when none is picked. */
export const parseCarTopic = (value: string | null): CarTab | null => (isCarTab(value) ? value : null);

export interface Vehicle { year: number; make: string; model: string; }

export const carYears = (): number[] =>
  Array.from({ length: CAR_MAX_YEAR - CAR_MIN_YEAR + 1 }, (_, i) => CAR_MAX_YEAR - i);

/** VINs are 17 characters and never contain I, O or Q. */
export const normalizeVin = (value: string): string => value.replace(/[\s-]/g, '').toUpperCase();
export const isValidVin = (value: string): boolean => /^[A-HJ-NPR-Z0-9]{17}$/.test(normalizeVin(value));

/** Shows a make the way drivers write it, whatever case the source used. */
export const displayMake = (make: string): string => {
  const wanted = make.trim().toLowerCase();
  const known = CAR_MAKES.find(name => name.toLowerCase() === wanted);
  if (known) return known;
  return make.trim().toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
};

/** The guide address for a vehicle; `tab` opens the guide on that topic. */
export const vehiclePath = ({ year, make, model }: Vehicle, vin?: string, tab?: CarTab | null): string => {
  const path = `${CAR_BASE_PATH}/${year}/${encodeURIComponent(make.trim().toLowerCase())}/${encodeURIComponent(model.trim())}`;
  const query = [vin && isValidVin(vin) ? `vin=${normalizeVin(vin)}` : '', tab ? `tab=${tab}` : ''].filter(Boolean).join('&');
  return query ? `${path}?${query}` : path;
};

/** Validates the address parts; null means the page should show its not-found state. */
export const parseVehicleParams = (year?: string, make?: string, model?: string): Vehicle | null => {
  if (!year || !/^\d{4}$/.test(year)) return null;
  const y = Number(year);
  if (y < CAR_MIN_YEAR || y > CAR_MAX_YEAR) return null;
  const clean = (value?: string) => (value ?? '').trim();
  const mk = clean(make);
  const md = clean(model);
  const ok = (value: string) => value.length > 0 && value.length <= 60 && /^[\p{L}\p{N} .&'()/+-]+$/u.test(value);
  if (!ok(mk) || !ok(md)) return null;
  return { year: y, make: displayMake(mk), model: md };
};

/** The model list repeats names across body types; keep one of each, A to Z. */
export const uniqueModelNames = (names: string[]): string[] =>
  [...new Set(names.map(name => name.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

/** NHTSA recall dates arrive as dd/mm/yyyy. */
export const formatRecallDate = (value?: string): string => {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value ?? '');
  if (!match) return '';
  const date = new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1])));
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
};

export interface Retailer { name: string; url: (vehicle: Vehicle, item: string) => string; }
const q = (vehicle: Vehicle, item: string) => encodeURIComponent(`${vehicle.year} ${vehicle.make} ${vehicle.model} ${item}`.trim());

export const PARTS_RETAILERS: Retailer[] = [
  { name: 'AutoZone', url: (v, item) => `https://www.autozone.com/searchresult?searchText=${q(v, item)}` },
  { name: "O'Reilly Auto Parts", url: (v, item) => `https://www.oreillyauto.com/search?q=${q(v, item)}` },
  { name: 'NAPA Auto Parts', url: (v, item) => `https://www.napaonline.com/en/search?text=${q(v, item)}` },
  { name: 'Advance Auto Parts', url: (v, item) => `https://shop.advanceautoparts.com/web/SearchResults?searchTerm=${q(v, item)}` },
  { name: 'Pronto', url: () => 'https://theprontonetwork.com/' },
  { name: 'RockAuto', url: v => `https://www.rockauto.com/en/catalog/${[v.make, String(v.year), v.model].map(part => encodeURIComponent(part.toLowerCase()).replace(/%20/g, '+')).join(',')}` },
  { name: 'PartsGeek', url: (v, item) => `https://www.partsgeek.com/ss/?i=1&ssq=${q(v, item)}` },
];

export const TIRE_RETAILERS: Retailer[] = [
  { name: 'American Tire Depot', url: () => 'https://www.americantiredepot.com/' },
  { name: 'Discount Tire', url: () => 'https://www.discounttire.com/' },
  { name: 'Les Schwab Tire Centers', url: () => 'https://www.lesschwab.com/tires' },
  { name: 'Costco', url: () => 'https://tires.costco.com/' },
  { name: 'Mavis Tire', url: () => 'https://www.mavis.com/' },
  { name: "America's Tire", url: () => 'https://www.americastire.com/' },
  { name: 'Big Brand Tire & Service', url: () => 'https://www.bigbrandtire.com/' },
];

export const isValidZip = (value: string): boolean => /^\d{5}$/.test(value.trim());
export type ShopRepairType = 'mechanical' | 'collision';
export const shopFinderLinks = (zip: string, repairType: ShopRepairType = 'mechanical') => {
  const query = repairType === 'collision'
    ? `certified auto body collision repair shop near ${zip.trim()}`
    : `auto repair shop near ${zip.trim()}`;
  const google = { name: 'Google Maps', url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` };
  // Mechanical shop directories are not collision-certification directories.
  if (repairType === 'collision') return [
    { name: 'Caliber Collision locations', url: 'https://www.caliber.com/find-a-location' },
    { name: 'CARSTAR body shops', url: 'https://www.carstar.com/locations/' },
    { name: 'Gerber Collision & Glass locations', url: 'https://www.gerbercollision.com/locations/all-locations/' },
    google,
  ];
  return [google,
  { name: 'AAA Approved Auto Repair', url: 'https://www.aaa.com/autorepair/' },
  { name: 'RepairPal Certified shops', url: 'https://repairpal.com/shops' },
  ];
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mentions = (title: string, word: string) =>
  word.length > 1 && new RegExp(`(^|[^a-z0-9])${escapeRegExp(word.toLowerCase())}([^a-z0-9]|$)`).test(title.toLowerCase());

/** Repair videos that name this model first, then this make; `matched` is false when neither is named. */
export const pickRepairVideos = <T extends { title: string }>(videos: T[], vehicle: Vehicle, limit = 8): { videos: T[]; matched: boolean } => {
  const byModel = videos.filter(video => mentions(video.title, vehicle.make) && mentions(video.title, vehicle.model));
  const byMake = videos.filter(video => mentions(video.title, vehicle.make) && !byModel.includes(video));
  const matches = [...byModel, ...byMake];
  return matches.length > 0 ? { videos: matches.slice(0, limit), matched: true } : { videos: videos.slice(0, limit), matched: false };
};
