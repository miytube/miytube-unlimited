/** CarVehicleInfo: general guidance shown on every vehicle guide. None of it is specific to one car. */

export type RepairVerdict = 'diy-easy' | 'diy-moderate' | 'shop';
export const VERDICT_LABEL: Record<RepairVerdict, string> = {
  'diy-easy': 'DIY · Easy',
  'diy-moderate': 'DIY · Some experience',
  shop: 'Certified shop',
};

export const REPAIR_JOBS: { job: string; verdict: RepairVerdict; why: string }[] = [
  { job: 'Wiper blades', verdict: 'diy-easy', why: 'No tools on most cars; blades clip on and off.' },
  { job: 'Engine air filter', verdict: 'diy-easy', why: 'Usually a few clips or screws on the airbox.' },
  { job: 'Cabin air filter', verdict: 'diy-easy', why: 'Often behind the glove box; no special tools.' },
  { job: 'Battery replacement', verdict: 'diy-easy', why: 'Basic wrench job. Some newer cars need the new battery registered with a scan tool.' },
  { job: 'Bulbs and fuses', verdict: 'diy-easy', why: 'Simple swaps, though some headlights need the bumper loosened.' },
  { job: 'Oil and filter change', verdict: 'diy-moderate', why: 'Needs safe jack stands or ramps, a drain pan and the correct oil from the owner\'s manual.' },
  { job: 'Brake pads and rotors', verdict: 'diy-moderate', why: 'Doable with hand tools, but brakes are safety-critical. If unsure, use a shop.' },
  { job: 'Spark plugs', verdict: 'diy-moderate', why: 'Easy on some engines, buried on others. Torque matters.' },
  { job: 'Coolant flush', verdict: 'diy-moderate', why: 'The system must be bled of air and the old coolant disposed of properly.' },
  { job: 'Alternator or starter', verdict: 'shop', why: 'Access is tight on many cars and a wrong diagnosis is costly.' },
  { job: 'Timing belt or chain', verdict: 'shop', why: 'A mistake can destroy the engine.' },
  { job: 'Transmission service or repair', verdict: 'shop', why: 'Needs the exact fluid, fill procedure and often a scan tool.' },
  { job: 'A/C repair', verdict: 'shop', why: 'Refrigerant handling requires certified equipment by law.' },
  { job: 'Airbags, ABS and steering', verdict: 'shop', why: 'Safety systems that need factory procedures and calibration.' },
  { job: 'Check engine light diagnosis', verdict: 'shop', why: 'A free code read at a parts store is a start, but a code is not a diagnosis.' },
];

export const FLUIDS: { name: string; search: string; note: string }[] = [
  { name: 'Engine oil', search: 'engine oil', note: 'The viscosity (such as 0W-20 or 5W-30) and capacity are printed on the oil filler cap and in the owner\'s manual.' },
  { name: 'Transmission fluid', search: 'transmission fluid', note: 'Automatic, CVT and manual gearboxes each need a specific fluid. The wrong one can ruin the transmission.' },
  { name: 'Engine coolant', search: 'coolant antifreeze', note: 'Coolant types are not interchangeable by color. Match the specification in the owner\'s manual.' },
  { name: 'Brake fluid', search: 'brake fluid', note: 'The DOT rating is marked on the brake fluid reservoir cap.' },
  { name: 'Power steering fluid', search: 'power steering fluid', note: 'Many newer cars have electric steering and use no fluid at all. Check the manual before buying.' },
];

export const MAINTENANCE: { item: string; typical: string }[] = [
  { item: 'Engine oil and filter', typical: 'Every 5,000 to 10,000 miles, depending on the oil and the maker' },
  { item: 'Tire rotation', typical: 'Every 5,000 to 7,500 miles' },
  { item: 'Tire pressure check', typical: 'Monthly, with the tires cold' },
  { item: 'Engine air filter', typical: 'Every 15,000 to 30,000 miles' },
  { item: 'Cabin air filter', typical: 'Every 15,000 to 25,000 miles' },
  { item: 'Brake fluid', typical: 'Every 2 to 3 years' },
  { item: 'Coolant', typical: 'Every 30,000 to 100,000 miles, depending on the coolant' },
  { item: 'Spark plugs', typical: 'Every 30,000 to 100,000 miles, depending on the plug type' },
];

export const INSURANCE_DISCOUNTS = [
  'Bundling auto with home or renters insurance',
  'Good driver and accident-free history',
  'Low annual mileage',
  'Anti-theft device or tracking system',
  'Paying in full or setting up automatic payments',
  'Good student and defensive driving course',
];

export const INSURERS = [
  { name: 'GEICO', url: 'https://www.geico.com/' },
  { name: 'Progressive', url: 'https://www.progressive.com/' },
  { name: 'State Farm', url: 'https://www.statefarm.com/' },
  { name: 'Allstate', url: 'https://www.allstate.com/' },
  { name: 'AAA Insurance', url: 'https://www.aaa.com/AAA/common/zipcodeGateway/index.html?area=insurance' },
];
