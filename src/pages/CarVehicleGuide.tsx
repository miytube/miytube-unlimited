import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, AlertTriangle, CheckCircle2, ExternalLink, Fuel, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VideoCard } from '@/components/VideoCard';
import { RetailerMenu } from '@/components/car/RetailerMenu';
import { CarPageHead } from '@/components/car/CarPageHead';
import { RepairWalkthrough } from '@/components/car/RepairWalkthrough';
import { fetchRepairWalkthroughs } from '@/lib/repairWalkthroughApi';
import { useUploadedVideos } from '@/context/UploadedVideosContext';
import { usePageSEO } from '@/hooks/usePageSEO';
import { filterVideosByCategory } from '@/utils/videoFiltering';
import { FLUIDS, INSURANCE_DISCOUNTS, INSURERS, MAINTENANCE, REPAIR_JOBS, VERDICT_LABEL, type RepairVerdict } from '@/data/carGuide';
import {
  CAR_BASE_PATH, CAR_REPAIR_CATEGORIES, PARTS_RETAILERS, TIRE_RETAILERS, formatRecallDate, isValidVin, isValidZip, normalizeVin,
  parseCarTab, parseVehicleParams, pickRepairVideos, shopFinderLinks, type ShopRepairType, type Vehicle,
} from '@/lib/carVehicleInfo';
import { decodeVin, fetchComplaintCount, fetchRecalls, fetchSafetyRatings } from '@/lib/carVehicleApi';

const verdictClass: Record<RepairVerdict, string> = {
  'diy-easy': 'border-car-emerald/40 text-car-emerald',
  'diy-moderate': 'border-car-amber/40 text-car-amber',
  shop: 'border-destructive/50 text-destructive',
};
const card = 'rounded-lg border border-border bg-card p-5';
const outLink = 'inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4 hover:no-underline';

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={outLink}>{children} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>
);

function VinSpecs({ vin }: { vin: string }) {
  const decoded = useQuery({ queryKey: ['car-vin', vin], queryFn: () => decodeVin(vin), staleTime: Infinity });
  if (decoded.isLoading) return <p className="text-muted-foreground">Decoding VIN…</p>;
  if (decoded.isError) return <p role="alert" className="text-destructive">The NHTSA VIN service did not respond, so VIN details are not shown.</p>;
  const row = decoded.data ?? {};
  const rows: [string, string][] = ([
    ['Trim', [row.Series, row.Trim].filter(Boolean).join(' ')],
    ['Body', row.BodyClass],
    ['Engine', [row.DisplacementL && `${Number(row.DisplacementL).toFixed(1)} L`, row.EngineCylinders && `${row.EngineCylinders} cylinders`, row.EngineModel].filter(Boolean).join(', ')],
    ['Fuel', row.FuelTypePrimary],
    ['Drive', row.DriveType],
    ['Transmission', [row.TransmissionStyle, row.TransmissionSpeeds && `${row.TransmissionSpeeds}-speed`].filter(Boolean).join(', ')],
    ['Doors', row.Doors],
    ['Built in', [row.PlantCity, row.PlantCountry].filter(Boolean).join(', ')],
  ] as [string, string | undefined][]).filter((entry): entry is [string, string] => Boolean(entry[1]));
  return (
    <section aria-label="VIN details" className={card}>
      <h2 className="font-semibold">Decoded from VIN <span className="font-mono text-muted-foreground">{vin}</span></h2>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map(([label, value]) => (<div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>))}
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">Source: NHTSA. Details the maker did not report to NHTSA are left out.</p>
    </section>
  );
}

function SpecsTab({ vehicle, vin, onVin }: { vehicle: Vehicle; vin: string | null; onVin: (vin: string) => void }) {
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');
  if (vin) return <VinSpecs vin={vin} />;
  return (
    <section aria-labelledby="specs-heading" className={card}>
      <h2 id="specs-heading" className="text-xl font-semibold">Specs for your exact car</h2>
      <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">Engine, drivetrain and body details differ between trims of the {vehicle.year} {vehicle.make} {vehicle.model}, so they are read from your VIN. Enter it to see what NHTSA has on file for your car.</p>
      <form className="mt-4 grid max-w-2xl gap-3 sm:grid-cols-[1fr_auto] sm:items-end" onSubmit={event => {
        event.preventDefault();
        if (!isValidVin(entry)) { setError('A VIN has exactly 17 letters and numbers, and never uses I, O or Q.'); return; }
        setError('');
        onVin(normalizeVin(entry));
      }}>
        <div className="space-y-2">
          <Label htmlFor="specs-vin">17-character VIN</Label>
          <Input id="specs-vin" value={entry} onChange={event => setEntry(event.target.value)} maxLength={20} autoComplete="off" spellCheck={false}
            placeholder="Found on the driver's door jamb or dashboard" className="min-h-11 font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal" />
        </div>
        <Button type="submit" className="min-h-11">Show my specs</Button>
        {error && <p role="alert" className="text-destructive sm:col-span-2">{error}</p>}
      </form>
    </section>
  );
}

function RepairTab({ vehicle }: { vehicle: Vehicle }) {
  const { uploadedVideos } = useUploadedVideos();
  const walkthroughs = useQuery({ queryKey: ['repair-walkthroughs', vehicle.year, vehicle.make, vehicle.model], queryFn: () => fetchRepairWalkthroughs(vehicle), staleTime: 5 * 60 * 1000 });
  const repairVideos = filterVideosByCategory(uploadedVideos, 'car-repairs', CAR_REPAIR_CATEGORIES);
  const picked = pickRepairVideos(repairVideos, vehicle);
  return (
    <div className="space-y-8">
      <section aria-labelledby="repair-jobs">
        <h2 id="repair-jobs" className="text-xl font-semibold">Can you fix it yourself?</h2>
        <p className="mt-1 text-muted-foreground">General guidance for most cars, not a rating for the {vehicle.make} {vehicle.model} specifically. Difficulty varies by engine and model.</p>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {REPAIR_JOBS.map(({ job, verdict, why }) => (
            <li key={job} className={card}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{job}</h3>
                <Badge variant="outline" className={verdictClass[verdict]}>{VERDICT_LABEL[verdict]}</Badge>
              </div>
              {verdict !== 'shop' && <RepairWalkthrough vehicle={vehicle} repair={job} videos={walkthroughs.data?.videos ?? []} creators={walkthroughs.data?.creators ?? {}} loading={walkthroughs.isPending} failed={walkthroughs.isError} retry={() => void walkthroughs.refetch()} />}
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{why}</p>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="repair-videos">
        <h2 id="repair-videos" className="text-xl font-semibold">{picked.matched ? `${vehicle.make} repair videos on MiyTube` : 'Car repair videos on MiyTube'}</h2>
        {picked.videos.length === 0 ? (
          <p className="mt-2 text-muted-foreground">No car repair videos have been uploaded yet. <Link to="/cars/repairs" className={outLink}>Open Car Repairs</Link></p>
        ) : (
          <>
            {!picked.matched && <p className="mt-1 text-muted-foreground">No video names the {vehicle.make} {vehicle.model} yet, so these are the latest general repair videos.</p>}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {picked.videos.map(video => (
                <VideoCard key={video.id} id={video.id} title={video.title} thumbnail={video.thumbnail} channelName="MiyTube" views={video.views} timestamp={video.timestamp} duration={video.duration} description={video.description} />
              ))}
            </div>
            <p className="mt-4"><Link to="/cars/repairs" className={outLink}>All car repair videos</Link></p>
          </>
        )}
      </section>
    </div>
  );
}

function FluidsTab({ vehicle }: { vehicle: Vehicle }) {
  return (
    <section aria-labelledby="fluids-heading">
      <h2 id="fluids-heading" className="text-xl font-semibold">Fluids</h2>
      <p className="mt-1 text-muted-foreground">Exact grades and capacities for the {vehicle.year} {vehicle.make} {vehicle.model} are in its owner's manual. Each store search below is already filled in with your vehicle.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {FLUIDS.map(fluid => (
          <li key={fluid.name} className={`${card} flex flex-col gap-4`}>
            <div><h3 className="font-semibold">{fluid.name}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{fluid.note}</p></div>
            <RetailerMenu label="Shop Retailers" retailers={PARTS_RETAILERS} vehicle={vehicle} item={fluid.search} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function TiresTab({ vehicle }: { vehicle: Vehicle }) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="tires-heading" className={card}>
        <h2 id="tires-heading" className="text-xl font-semibold">Tires</h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">Your factory tire size and the correct front and rear pressure are on the sticker inside the driver's door jamb. The size also appears on the tire sidewall, in a form like 245/45R18. Use the door sticker for pressure, not the maximum printed on the tire.</p>
        <div className="mt-4"><RetailerMenu label="Shop Tire Retailers" retailers={TIRE_RETAILERS} vehicle={vehicle} item="tires" /></div>
      </section>
      <section aria-labelledby="maintenance-heading">
        <h2 id="maintenance-heading" className="text-xl font-semibold">Typical maintenance</h2>
        <p className="mt-1 text-muted-foreground">Common ranges across makes. The schedule in your owner's manual is the one to follow.</p>
        <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-card">
          {MAINTENANCE.map(({ item, typical }) => (
            <li key={item} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"><span className="font-medium">{item}</span><span className="text-sm text-muted-foreground sm:text-right">{typical}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function SafetyTab({ vehicle }: { vehicle: Vehicle }) {
  const key = [vehicle.year, vehicle.make, vehicle.model];
  const recalls = useQuery({ queryKey: ['car-recalls', ...key], queryFn: () => fetchRecalls(vehicle), staleTime: Infinity });
  const ratings = useQuery({ queryKey: ['car-ratings', ...key], queryFn: () => fetchSafetyRatings(vehicle), staleTime: Infinity });
  const complaints = useQuery({ queryKey: ['car-complaints', ...key], queryFn: () => fetchComplaintCount(vehicle), staleTime: Infinity });
  return (
    <div className="space-y-8">
      <section aria-labelledby="recalls-heading">
        <h2 id="recalls-heading" className="text-xl font-semibold">Safety recalls</h2>
        {recalls.isLoading && <p className="mt-2 text-muted-foreground">Checking NHTSA recall records…</p>}
        {recalls.isError && <p role="alert" className="mt-2 text-destructive">NHTSA recall records did not load. Please try again in a moment.</p>}
        {recalls.isSuccess && (recalls.data.length === 0 ? (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-car-emerald/40 bg-card p-4"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-car-emerald" aria-hidden="true" /><span>NHTSA lists no recall campaigns for the {vehicle.year} {vehicle.make} {vehicle.model}.</span></p>
        ) : (
          <>
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-car-amber/40 bg-card p-4"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-car-amber" aria-hidden="true" /><span><strong>{recalls.data.length} recall {recalls.data.length === 1 ? 'campaign' : 'campaigns'}</strong> on record for this model year. A campaign may cover only some cars and may already be repaired on yours.</span></p>
            <ul className="mt-4 space-y-3">
              {recalls.data.map(recall => (
                <li key={recall.NHTSACampaignNumber} className={card}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{recall.Component}</h3>
                    {recall.parkIt && <Badge variant="outline" className="border-destructive/50 text-destructive">Do not drive</Badge>}
                    {recall.parkOutSide && <Badge variant="outline" className="border-destructive/50 text-destructive">Park outside</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">Campaign {recall.NHTSACampaignNumber}{formatRecallDate(recall.ReportReceivedDate) && ` · ${formatRecallDate(recall.ReportReceivedDate)}`}</p>
                  <p className="mt-3 text-sm leading-relaxed">{recall.Summary}</p>
                  {recall.Consequence && <p className="mt-2 text-sm leading-relaxed"><span className="font-semibold">Risk: </span>{recall.Consequence}</p>}
                  {recall.Remedy && <p className="mt-2 text-sm leading-relaxed"><span className="font-semibold">Fix: </span>{recall.Remedy}</p>}
                </li>
              ))}
            </ul>
          </>
        ))}
        <p className="mt-4 text-muted-foreground">To see whether a recall is still open on your own car, enter your VIN at <Out href="https://www.nhtsa.gov/recalls">NHTSA.gov/recalls</Out>. Recall repairs are free at the dealer.</p>
      </section>

      <section aria-labelledby="ratings-heading">
        <h2 id="ratings-heading" className="text-xl font-semibold">Crash ratings and complaints</h2>
        {ratings.isLoading && <p className="mt-2 text-muted-foreground">Loading NHTSA ratings…</p>}
        {ratings.isError && <p role="alert" className="mt-2 text-destructive">NHTSA crash ratings did not load.</p>}
        {ratings.isSuccess && ratings.data.length === 0 && <p className="mt-2 text-muted-foreground">NHTSA has no crash-test ratings on file for this vehicle.</p>}
        {ratings.isSuccess && ratings.data.length > 0 && (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {ratings.data.map(rating => (
              <li key={rating.description} className={card}>
                <h3 className="font-semibold">{rating.description}</h3>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  {([['Overall', rating.overall], ['Front crash', rating.front], ['Side crash', rating.side], ['Rollover', rating.rollover]] as const).map(([label, value]) => (
                    <div key={label}><dt className="text-muted-foreground">{label}</dt><dd className="flex items-center gap-1 font-medium">{/^\d$/.test(value) ? <>{value} of 5 <Star className="h-4 w-4 fill-current text-car-amber" aria-hidden="true" /></> : value}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        )}
        {complaints.isSuccess && <p className="mt-4 text-muted-foreground">Owners have filed <strong className="text-foreground">{complaints.data.toLocaleString('en-US')}</strong> {complaints.data === 1 ? 'complaint' : 'complaints'} with NHTSA about this model year.</p>}
      </section>
    </div>
  );
}

function ShopsTab({ vehicle, vin }: { vehicle: Vehicle; vin: string | null }) {
  const [zip, setZip] = useState('');
  const [search, setSearch] = useSearchParams();
  const repairType: ShopRepairType = search.get('repairType') === 'collision' ? 'collision' : 'mechanical';
  const changeRepairType = (value: ShopRepairType) => setSearch(previous => {
    const next = new URLSearchParams(previous);
    next.set('repairType', value);
    return next;
  }, { replace: true });
  const fuel = useQuery({ queryKey: ['car-vin', vin], queryFn: () => decodeVin(vin!), enabled: Boolean(vin), staleTime: Infinity });
  const fuelType = fuel.data?.FuelTypePrimary;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <fieldset className="min-w-0 lg:col-span-3">
        <legend className="mb-2 text-sm font-semibold">Choose your repair type</legend>
        <div className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
          {([['mechanical', 'Mechanical Repair'], ['collision', 'Auto Body & Collision']] as const).map(([value, label]) => (
            <label key={value} className="relative cursor-pointer">
              <input type="radio" name="car-repair-type" value={value} checked={repairType === value} onChange={() => changeRepairType(value)} className="peer sr-only" />
              <span className="flex min-h-11 items-center rounded-md px-4 py-2 text-sm font-semibold text-muted-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {repairType === 'collision' && (
        <details className="rounded-lg border border-car-amber/40 bg-car-amber/5 p-5 lg:col-span-3">
          <summary className="cursor-pointer text-lg font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">Traffic Accident & Collision Guide</summary>
          <div className="mt-4 space-y-5 text-sm leading-relaxed">
            <p className="font-medium">Safety first: check for injuries, call 911 when needed, and move to a safe location when possible. Never enter traffic to take a photo.</p>
            <div className="grid gap-5 md:grid-cols-3">
              <section>
                <h3 className="mb-2 font-semibold">Your choice of repair shop</h3>
                <p>You can generally choose your own repair shop; an insurer's recommended shop is not your only option. Rules vary by state, and your policy's coverage, deductible and payment limits still apply. Confirm your rights with your state insurance department and request a written estimate.</p>
              </section>
              <section>
                <h3 className="mb-2 font-semibold">What to photograph at the scene</h3>
                <ul className="list-disc space-y-1 pl-5">
                  <li>Wide views of the scene and vehicle positions, if safe.</li>
                  <li>Damage on every involved vehicle, close-up and wide.</li>
                  <li>License plates, street signs, signals and lane markings.</li>
                  <li>Skid marks, debris, road conditions and visibility.</li>
                  <li>Insurance cards and contact details, with permission; keep them private.</li>
                </ul>
              </section>
              <section>
                <h3 className="mb-2 font-semibold">Ask about ADAS calibration</h3>
                <p>Advanced driver assistance systems (ADAS) use cameras and radar for features such as automatic emergency braking, lane assistance and blind-spot warnings. An impact or repair can shift sensors even when the car looks fine. Ask the shop to follow your vehicle manufacturer's inspection, scan and calibration procedures and provide documentation before you rely on those features.</p>
              </section>
            </div>
            <p className="text-muted-foreground">General guidance, not legal advice. A search result does not verify a shop's certification. Ask about manufacturer or I-CAR credentials and ADAS capability.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Out href="https://www.insurance.ca.gov/01-consumers/105-type/95-guides/01-auto/hadaccident.cfm">California insurance consumer guide</Out>
              <Out href="https://exchange.aaa.com/automotive/roadside-assistance/auto-collision-tips/">AAA collision checklist</Out>
              <Out href="https://www.aaa.com/autorepair/articles/adas-sensor-calibration-increases-repair-costs">AAA ADAS guidance</Out>
            </div>
            <Button className="h-auto min-h-11 whitespace-normal" onClick={() => {
              const insurance = document.getElementById('car-insurance-quotes');
              insurance?.focus({ preventScroll: true });
              insurance?.scrollIntoView({ block: 'center' });
            }}>Compare Car Insurance Quotes</Button>
          </div>
        </details>
      )}
      <section aria-labelledby="shops-heading" className={card}>
        <h2 id="shops-heading" className="text-xl font-semibold">{repairType === 'collision' ? 'Auto body & collision shops near you' : 'Repair shops near you'}</h2>
        <div className="mt-3 space-y-2">
          <Label htmlFor="car-zip">ZIP code</Label>
          <Input id="car-zip" value={zip} onChange={event => setZip(event.target.value.replace(/\D/g, '').slice(0, 5))} inputMode="numeric" placeholder="90210" className="min-h-11" />
        </div>
        {isValidZip(zip) ? (
          <ul className="mt-4 space-y-3">{shopFinderLinks(zip, repairType).map(link => <li key={link.name}><Out href={link.url}>{link.name}</Out></li>)}</ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Enter a 5-digit ZIP code to open shop finders for your area.</p>
        )}
        {repairType === 'collision' && isValidZip(zip) && (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Shop finders open in a new tab. Enter your ZIP code on the shop's website to find nearby locations. If Google is blocked, use one of the direct shop finders above instead.</p>
        )}
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{repairType === 'collision' ? 'Verify collision-repair credentials, manufacturer approvals and ADAS calibration capability directly with the shop. Get a written estimate before work starts.' : 'Look for ASE-certified technicians and a written estimate before work starts.'}</p>
      </section>

      <section aria-labelledby="gas-heading" className={card}>
        <h2 id="gas-heading" className="flex items-center gap-2 text-xl font-semibold"><Fuel className="h-5 w-5 text-car-amber" aria-hidden="true" /> Gas</h2>
        {fuelType && <p className="mt-3">NHTSA lists this car's fuel as <strong>{fuelType}</strong>.</p>}
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">The octane your {vehicle.make} {vehicle.model} needs is printed inside the fuel door and in the owner's manual. If it says premium is required, use premium. If it says regular, higher octane adds cost with no benefit.</p>
        <p className="mt-3 text-sm"><Out href="https://www.fueleconomy.gov/feg/findacar.shtml">Official MPG at FuelEconomy.gov</Out></p>
      </section>

      <section id="car-insurance-quotes" tabIndex={-1} aria-labelledby="insurance-heading" className={`${card} scroll-mt-28 focus:outline-none focus:ring-2 focus:ring-primary`}>
        <h2 id="insurance-heading" className="text-xl font-semibold">Car insurance</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Rates for the same car differ widely between companies, so compare at least three quotes. Discounts to ask for:</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{INSURANCE_DISCOUNTS.map(discount => <li key={discount}>{discount}</li>)}</ul>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">{INSURERS.map(insurer => <li key={insurer.name}><Out href={insurer.url}>{insurer.name}</Out></li>)}</ul>
      </section>
    </div>
  );
}

const TAB_LABELS = { specs: 'Specs', fluids: 'Fluids', repair: 'Repairs', tires: 'Tires & Maintenance', safety: 'Safety & Recalls', shops: 'Shops & Insurance' } as const;

export default function CarVehicleGuide() {
  const params = useParams();
  const [search, setSearch] = useSearchParams();
  const vehicle = parseVehicleParams(params.year, params.make, params.model);
  const rawVin = search.get('vin');
  const vin = rawVin && isValidVin(rawVin) ? normalizeVin(rawVin) : null;
  // A VIN lookup opens on that car's specs; a plain lookup opens on repairs.
  const tab = parseCarTab(search.get('tab'), vin ? 'specs' : 'repair');
  const setParam = (key: string, value: string) => setSearch(prev => { const next = new URLSearchParams(prev); next.set(key, value); return next; }, { replace: true });
  const name = vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : '';

  usePageSEO({
    title: vehicle ? `${name}: Recalls, Fluids, Tires and Repair Help | CarVehicleInfo` : 'Vehicle not found | CarVehicleInfo',
    description: vehicle ? `Official NHTSA recalls and safety ratings for the ${name}, plus fluid and tire guidance, parts and tire stores, repair shops and repair videos.` : undefined,
    path: vehicle ? `${CAR_BASE_PATH}/${params.year}/${params.make}/${params.model}` : CAR_BASE_PATH,
  });

  return (
    <main className="car-page min-h-screen bg-background px-5 py-6 sm:px-10">
      <CarPageHead />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-b border-border pb-5">
        <Link to={CAR_BASE_PATH} className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> CarVehicleInfo</Link>
        <Link to="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">MiyTube</Link>
      </header>
      <div className="mx-auto max-w-6xl py-8">
        {!vehicle ? (
          <section className="py-16 text-center">
            <h1 className="text-3xl font-bold">Vehicle not found</h1>
            <p className="mt-3 text-muted-foreground">That address does not match a vehicle from 1990 or later.</p>
            <Button asChild className="mt-6 min-h-12"><Link to={CAR_BASE_PATH}>Look up a vehicle</Link></Button>
          </section>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="car-eyebrow">Vehicle guide</p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">{name}</h1>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="min-h-11 font-bold"><Link to={`/codes?year=${vehicle.year}&make=${encodeURIComponent(vehicle.make)}&model=${encodeURIComponent(vehicle.model)}`}>Check Engine Codes</Link></Button>
                <Button variant="outline" asChild className="min-h-11"><Link to={CAR_BASE_PATH}>Change vehicle</Link></Button>
              </div>
            </div>
            <Tabs value={tab} onValueChange={value => setParam('tab', value)} className="mt-8">
              <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
                {(Object.keys(TAB_LABELS) as (keyof typeof TAB_LABELS)[]).map(id => <TabsTrigger key={id} value={id} className="min-h-10">{TAB_LABELS[id]}</TabsTrigger>)}
              </TabsList>
              <TabsContent value="specs" className="mt-6"><SpecsTab vehicle={vehicle} vin={vin} onVin={value => setParam('vin', value)} /></TabsContent>
              <TabsContent value="fluids" className="mt-6"><FluidsTab vehicle={vehicle} /></TabsContent>
              <TabsContent value="repair" className="mt-6"><RepairTab vehicle={vehicle} /></TabsContent>
              <TabsContent value="tires" className="mt-6"><TiresTab vehicle={vehicle} /></TabsContent>
              <TabsContent value="safety" className="mt-6"><SafetyTab vehicle={vehicle} /></TabsContent>
              <TabsContent value="shops" className="mt-6"><ShopsTab vehicle={vehicle} vin={vin} /></TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </main>
  );
}
