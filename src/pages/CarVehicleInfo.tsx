import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Car, Check, Database, Droplets, Gauge, MapPin, ScanLine, ShieldCheck, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CarPageHead } from '@/components/car/CarPageHead';
import { CodeSearch } from '@/components/car/CodeSearch';
import { usePageSEO } from '@/hooks/usePageSEO';
import { CAR_MAKES, carYears, isValidVin, normalizeVin, parseCarTopic, vehiclePath, type CarTab } from '@/lib/carVehicleInfo';
import { decodeVin, fetchModels } from '@/lib/carVehicleApi';
import garagePhoto from '@/assets/car-garage-sedan.jpg.asset.json';

const TOPICS: { id: CarTab; Icon: typeof Car; title: string; text: string }[] = [
  { id: 'specs', Icon: Gauge, title: 'Specs', text: 'Engine, drivetrain, body and build details that NHTSA has on file for your VIN.' },
  { id: 'fluids', Icon: Droplets, title: 'Fluids', text: 'Oil, transmission, coolant, brake and steering fluid, with seven parts stores.' },
  { id: 'repair', Icon: Wrench, title: 'Repairs', text: 'Which jobs you can do yourself, which need a certified shop, and repair videos.' },
  { id: 'shops', Icon: MapPin, title: 'Shops & Insurance', text: 'Repair shops near your ZIP code, the right fuel and insurance quotes to compare.' },
];
const PROMISES = ['Vehicle-specific data', 'Always free', 'Built for real drivers'];
const tabTrigger = 'min-h-11 gap-2 rounded-none border-b-2 border-transparent bg-transparent px-1 text-sm font-semibold text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none';
const fieldTrigger = 'min-h-12 border-input bg-background/60 text-base font-semibold';

export default function CarVehicleInfo() {
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const finderRef = useRef<HTMLElement>(null);
  const [year, setYear] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [vin, setVin] = useState('');
  const [vinError, setVinError] = useState('');
  const [pickError, setPickError] = useState('');

  const topic = parseCarTopic(search.get('topic'));
  const topicTitle = TOPICS.find(entry => entry.id === topic)?.title;
  const mode = search.get('mode') === 'vin' ? 'vin' : 'ymm';
  const setParam = (key: string, value: string | null) => setSearch(prev => {
    const next = new URLSearchParams(prev);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  }, { replace: true });

  usePageSEO({
    title: 'CarVehicleInfo | Specs, Fluids, Recalls and Repair Help for Your Car | MiyTube',
    description: 'Look up any car from 1990 on by year, make and model or by VIN. Official NHTSA recalls and safety ratings, fluid and tire guidance, parts stores and repair videos.',
    path: '/car-vehicle-info',
  });

  const models = useQuery({
    queryKey: ['car-models', year, make],
    queryFn: () => fetchModels(Number(year), make),
    enabled: Boolean(year && make),
    staleTime: Infinity,
  });

  const vinLookup = useMutation({
    mutationFn: (value: string) => decodeVin(value),
    onSuccess: (row, value) => {
      const decodedYear = Number(row.ModelYear);
      if (!row.Make || !row.Model || !decodedYear) {
        setVinError('NHTSA could not identify a vehicle from that VIN. Check each character, or look it up by year, make and model.');
        return;
      }
      navigate(vehiclePath({ year: decodedYear, make: row.Make, model: row.Model }, value, topic));
    },
    onError: () => setVinError('The NHTSA VIN service did not respond. Please try again in a moment.'),
  });

  const chooseTopic = (id: CarTab) => {
    // With a car already picked, the card opens that part of its guide straight away.
    if (year && make && model) { navigate(vehiclePath({ year: Number(year), make, model }, undefined, id)); return; }
    setParam('topic', id);
    setPickError('');
    finderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    finderRef.current?.focus({ preventScroll: true });
  };

  return (
    <main className="car-page min-h-screen bg-background">
      <CarPageHead />
      <div className="relative isolate overflow-hidden">
        <img src={garagePhoto.url} alt="" width={1792} height={1008} fetchPriority="high"
          className="car-hero-photo absolute inset-y-0 right-0 -z-20 h-[38rem] w-full object-cover object-right opacity-45 brightness-150 sm:h-[44rem] md:opacity-100 lg:w-[78%]" />
        <div className="car-hero-fade absolute inset-0 -z-10" aria-hidden="true" />

        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <header className="flex items-center justify-between gap-4 py-5">
            <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> MiyTube</Link>
            <Link to="/cars/repairs" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><Wrench className="h-4 w-4" /> Car repair videos</Link>
          </header>

          <section className="pb-10 pt-6 sm:pt-10">
            <p className="car-eyebrow flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" /> Your car, understood.</p>
            <h1 className="mt-5 max-w-2xl text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Every Spec, Fluid, Repair &amp; Shop <span className="block text-primary">for Your Car.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-8 text-muted-foreground">Everything you need to know. Nothing you don't. One place to understand, maintain, and care for your car.</p>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {PROMISES.map(promise => <li key={promise} className="flex items-center gap-2"><Check className="h-4 w-4 text-car-emerald" aria-hidden="true" /> {promise}</li>)}
            </ul>
          </section>

          <section ref={finderRef} tabIndex={-1} aria-labelledby="car-finder" className="car-panel scroll-mt-6 p-5 outline-none backdrop-blur-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-secondary"><Car className="h-5 w-5 text-primary" aria-hidden="true" /></span>
                <div>
                  <h2 id="car-finder" className="text-lg font-bold">Let's find your vehicle</h2>
                  <p className="text-sm text-muted-foreground">Your car. <span className="text-primary">Your exact information.</span></p>
                </div>
              </div>
              <span className="rounded border border-car-emerald/50 px-2.5 py-1 text-xs font-extrabold tracking-widest text-car-emerald">100% FREE</span>
            </div>

            {topicTitle && (
              <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm" aria-live="polite">
                <span>Pick your car below to open its <strong className="text-primary">{topicTitle}</strong> guide.</span>
                <button type="button" onClick={() => setParam('topic', null)} className="font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">Clear</button>
              </p>
            )}

            <Tabs value={mode} onValueChange={value => setParam('mode', value === 'vin' ? 'vin' : null)} className="mt-5">
              <TabsList className="h-auto w-full justify-start gap-6 rounded-none border-b border-border bg-transparent p-0">
                <TabsTrigger value="ymm" className={tabTrigger}><Car className="h-4 w-4" aria-hidden="true" /> By Year / Make / Model</TabsTrigger>
                <TabsTrigger value="vin" className={tabTrigger}><ScanLine className="h-4 w-4" aria-hidden="true" /> By VIN</TabsTrigger>
              </TabsList>

              <TabsContent value="ymm" className="mt-6">
                <form className="grid gap-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end" onSubmit={event => {
                  event.preventDefault();
                  if (!year || !make || !model) { setPickError('Pick a year, make and model first.'); return; }
                  navigate(vehiclePath({ year: Number(year), make, model }, undefined, topic));
                }}>
                  <div className="space-y-2">
                    <Label htmlFor="car-year" className="font-bold">Year</Label>
                    <Select value={year} onValueChange={value => { setYear(value); setModel(''); setPickError(''); }}>
                      <SelectTrigger id="car-year" className={fieldTrigger}><SelectValue placeholder="Select year" /></SelectTrigger>
                      <SelectContent className="car-page max-h-72">{carYears().map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="car-make" className="font-bold">Make</Label>
                    <Select value={make} onValueChange={value => { setMake(value); setModel(''); setPickError(''); }}>
                      <SelectTrigger id="car-make" className={fieldTrigger}><SelectValue placeholder="Select make" /></SelectTrigger>
                      <SelectContent className="car-page max-h-72">{CAR_MAKES.map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="car-model" className="font-bold">Model</Label>
                    <Select value={model} onValueChange={value => { setModel(value); setPickError(''); }} disabled={!models.data?.length}>
                      <SelectTrigger id="car-model" className={fieldTrigger}>
                        <SelectValue placeholder={models.isLoading ? 'Loading models…' : 'Select model'} />
                      </SelectTrigger>
                      <SelectContent className="car-page max-h-72">{(models.data ?? []).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="min-h-12 px-8 text-base font-bold">View My Vehicle Guide <ArrowRight className="ml-2 h-5 w-5" /></Button>
                  <div className="md:col-span-4" aria-live="polite">
                    {pickError && <p role="alert" className="text-car-amber">{pickError}</p>}
                    {models.isError && <p role="alert" className="text-destructive">The NHTSA model list did not load. Please try again in a moment.</p>}
                    {models.isSuccess && models.data.length === 0 && <p className="text-muted-foreground">NHTSA lists no {make} models for {year}. Try another year.</p>}
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="vin" className="mt-6">
                <form className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end" onSubmit={event => {
                  event.preventDefault();
                  setVinError('');
                  if (!isValidVin(vin)) { setVinError('A VIN has exactly 17 letters and numbers, and never uses I, O or Q.'); return; }
                  vinLookup.mutate(normalizeVin(vin));
                }}>
                  <div className="space-y-2">
                    <Label htmlFor="car-vin" className="font-bold">17-character VIN</Label>
                    <Input id="car-vin" value={vin} onChange={event => setVin(event.target.value)} maxLength={20} autoComplete="off" spellCheck={false}
                      placeholder="Found on the driver's door jamb or dashboard" className="min-h-12 bg-background/60 font-mono text-base uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal" />
                  </div>
                  <Button type="submit" disabled={vinLookup.isPending} className="min-h-12 px-8 text-base font-bold">{vinLookup.isPending ? 'Decoding…' : 'View My Vehicle Guide'} <ArrowRight className="ml-2 h-5 w-5" /></Button>
                  {vinError && <p role="alert" className="text-destructive md:col-span-2">{vinError}</p>}
                </form>
              </TabsContent>
            </Tabs>

            <p className="mt-6 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-car-emerald" aria-hidden="true" /> No sign-up. No guesswork. Just the right information.</p>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 py-6 text-sm text-muted-foreground">
            <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> A smarter starting point for car ownership</p>
            <p className="flex items-center gap-2"><Database className="h-4 w-4" aria-hidden="true" /> Powered by <strong className="text-foreground">NHTSA vehicle data</strong> <span className="h-1.5 w-1.5 rounded-full bg-car-emerald" aria-hidden="true" /> <span className="text-xs font-bold tracking-widest">LIVE</span></p>
          </div>
        </div>
      </div>

      <section aria-labelledby="car-covers" className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8">
        <p className="car-eyebrow">Less searching. More knowing.</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <h2 id="car-covers" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your entire car. One place.</h2>
          <p className="max-w-xs text-sm leading-7 text-muted-foreground">From the first detail to the next repair, start with information that fits your vehicle.</p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOPICS.map(({ id, Icon, title, text }) => (
            <li key={id}>
              <button type="button" onClick={() => chooseTopic(id)} aria-pressed={topic === id} className="car-topic flex h-full w-full flex-col p-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-secondary"><Icon className="h-5 w-5 text-primary" aria-hidden="true" /></span>
                <span className="mt-4 text-lg font-bold">{title}</span>
                <span className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary">Open {title} <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted-foreground">Vehicle, recall and safety data comes from the U.S. National Highway Traffic Safety Administration (NHTSA).</p>
      </section>

      <section aria-labelledby="car-codes" className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
        <div className="car-panel p-5 sm:p-7">
          <p className="car-eyebrow">Check engine light on?</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <h2 id="car-codes" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Check Engine Codes</h2>
            <Link to="/codes" className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-primary">Open the code decoder <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <p className="mb-5 mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">Type the code from your scanner to see what it means, how serious it is and whether you can fix it yourself{year && make && model ? `, written for your ${year} ${make} ${model}` : ''}.</p>
          <CodeSearch id="car-codes-search" hidePicker vehicle={year && make && model ? { year: Number(year), make, model } : null} />
        </div>
      </section>
    </main>
  );
}
