import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Car, Droplets, ShieldCheck, Wrench, CircleDot, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePageSEO } from '@/hooks/usePageSEO';
import { CAR_MAKES, carYears, isValidVin, normalizeVin, vehiclePath } from '@/lib/carVehicleInfo';
import { decodeVin, fetchModels } from '@/lib/carVehicleApi';

const covers = [
  { Icon: Wrench, title: 'Repair: DIY or shop', text: 'Which jobs you can do yourself and which need a certified shop.' },
  { Icon: Droplets, title: 'Fluids', text: 'Oil, transmission, coolant, brake and steering fluid, with seven parts stores.' },
  { Icon: CircleDot, title: 'Tires and maintenance', text: 'Where to find your tire size, typical service intervals and seven tire stores.' },
  { Icon: ShieldCheck, title: 'Safety and recalls', text: 'Official NHTSA recalls, crash ratings and owner complaints.' },
  { Icon: MapPin, title: 'Shops, gas and insurance', text: 'Repair shops near you, the right fuel and insurance discounts to ask for.' },
];

export default function CarVehicleInfo() {
  const navigate = useNavigate();
  const [year, setYear] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [vin, setVin] = useState('');
  const [vinError, setVinError] = useState('');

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
      navigate(vehiclePath({ year: decodedYear, make: row.Make, model: row.Model }, value));
    },
    onError: () => setVinError('The NHTSA VIN service did not respond. Please try again in a moment.'),
  });

  return (
    <main className="car-page min-h-screen bg-background px-5 py-6 sm:px-10">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 border-b border-border pb-5">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> MiyTube</Link>
        <Link to="/cars/repairs" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><Wrench className="h-4 w-4" /> Car repair videos</Link>
      </header>

      <div className="mx-auto max-w-5xl py-10 sm:py-14">
        <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary"><Car className="h-4 w-4" /> CarVehicleInfo</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Every spec, fluid, repair and shop for your car</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">Pick your car or enter its VIN. You get official recall and safety records, fluid and tire guidance, stores to buy from, and repair videos in one place.</p>

        <section aria-label="Find your vehicle" className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
          <Tabs defaultValue="ymm">
            <TabsList className="grid h-auto w-full grid-cols-2 sm:w-96">
              <TabsTrigger value="ymm" className="min-h-10">Year / Make / Model</TabsTrigger>
              <TabsTrigger value="vin" className="min-h-10">VIN lookup</TabsTrigger>
            </TabsList>

            <TabsContent value="ymm" className="mt-5">
              <form className="grid gap-4 sm:grid-cols-3" onSubmit={event => {
                event.preventDefault();
                if (year && make && model) navigate(vehiclePath({ year: Number(year), make, model }));
              }}>
                <div className="space-y-2">
                  <Label htmlFor="car-year">Year</Label>
                  <Select value={year} onValueChange={value => { setYear(value); setModel(''); }}>
                    <SelectTrigger id="car-year" className="min-h-11"><SelectValue placeholder="Select year" /></SelectTrigger>
                    <SelectContent className="car-page max-h-72">{carYears().map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="car-make">Make</Label>
                  <Select value={make} onValueChange={value => { setMake(value); setModel(''); }}>
                    <SelectTrigger id="car-make" className="min-h-11"><SelectValue placeholder="Select make" /></SelectTrigger>
                    <SelectContent className="car-page max-h-72">{CAR_MAKES.map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="car-model">Model</Label>
                  <Select value={model} onValueChange={setModel} disabled={!models.data?.length}>
                    <SelectTrigger id="car-model" className="min-h-11">
                      <SelectValue placeholder={!year || !make ? 'Pick year and make first' : models.isLoading ? 'Loading models…' : 'Select model'} />
                    </SelectTrigger>
                    <SelectContent className="car-page max-h-72">{(models.data ?? []).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-3" aria-live="polite">
                  {models.isError && <p role="alert" className="mb-3 text-destructive">The NHTSA model list did not load. Please try again in a moment.</p>}
                  {models.isSuccess && models.data.length === 0 && <p className="mb-3 text-muted-foreground">NHTSA lists no {make} models for {year}. Try another year.</p>}
                  <Button type="submit" disabled={!year || !make || !model} className="min-h-12 text-base">Show my vehicle guide <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="vin" className="mt-5">
              <form className="space-y-4" onSubmit={event => {
                event.preventDefault();
                setVinError('');
                if (!isValidVin(vin)) { setVinError('A VIN has exactly 17 letters and numbers, and never uses I, O or Q.'); return; }
                vinLookup.mutate(normalizeVin(vin));
              }}>
                <div className="space-y-2">
                  <Label htmlFor="car-vin">17-character VIN</Label>
                  <Input id="car-vin" value={vin} onChange={event => setVin(event.target.value)} maxLength={20} autoComplete="off" spellCheck={false}
                    placeholder="Found on the driver's door jamb or dashboard" className="min-h-11 font-mono uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal" />
                </div>
                {vinError && <p role="alert" className="text-destructive">{vinError}</p>}
                <Button type="submit" disabled={vinLookup.isPending} className="min-h-12 text-base">{vinLookup.isPending ? 'Decoding…' : 'Decode VIN'} <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </form>
            </TabsContent>
          </Tabs>
        </section>

        <section aria-labelledby="car-covers" className="mt-10">
          <h2 id="car-covers" className="text-xl font-semibold">What your vehicle guide covers</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {covers.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-lg border border-border bg-card p-4">
                <Icon className="h-5 w-5 text-car-emerald" aria-hidden="true" />
                <h3 className="mt-2 font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">Vehicle, recall and safety data comes from the U.S. National Highway Traffic Safety Administration (NHTSA).</p>
        </section>
      </div>
    </main>
  );
}
