import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAR_MAKES, carYears, type Vehicle } from '@/lib/carVehicleInfo';
import { fetchModels } from '@/lib/carVehicleApi';
import { COMMON_OBD_CODES, isValidObdCode, obdCodePath } from '@/lib/obdCodes';

interface CodeSearchProps {
  /** Prefix that keeps field ids unique when two searches share a page. */
  id: string;
  /** Starts the vehicle picker on this vehicle. */
  initialVehicle?: Vehicle | null;
  /** A vehicle chosen elsewhere on the page; when set, the picker is hidden and this vehicle is used. */
  vehicle?: Vehicle | null;
  hidePicker?: boolean;
}

const field = 'min-h-12 border-input bg-background/60 text-base font-semibold';

/** Trouble code search: a code box, an optional vehicle, and one-tap chips for the most common codes. */
export function CodeSearch({ id, initialVehicle, vehicle, hidePicker = false }: CodeSearchProps) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [year, setYear] = useState(initialVehicle ? String(initialVehicle.year) : '');
  const [make, setMake] = useState(initialVehicle?.make ?? '');
  const [model, setModel] = useState(initialVehicle?.model ?? '');
  const showPicker = !hidePicker && !vehicle;

  const models = useQuery({
    queryKey: ['car-models', year, make],
    queryFn: () => fetchModels(Number(year), make),
    enabled: showPicker && Boolean(year && make),
    staleTime: Infinity,
  });

  const picked: Vehicle | null = vehicle ?? (year && make && model ? { year: Number(year), make, model } : null);
  const half = showPicker && Boolean(year || make) && !picked;

  return (
    <div>
      <form className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end" onSubmit={event => {
        event.preventDefault();
        if (!isValidObdCode(code)) { setError('Enter the 5-character code from your scanner, like P0420.'); return; }
        if (half) { setError('Finish picking the year, make and model, or clear the vehicle.'); return; }
        navigate(obdCodePath(code, picked));
      }}>
        <div className="space-y-2">
          <Label htmlFor={`${id}-code`} className="font-bold">Trouble code</Label>
          <Input id={`${id}-code`} value={code} onChange={event => { setCode(event.target.value); setError(''); }} maxLength={7} autoComplete="off" spellCheck={false}
            placeholder="P0420" aria-describedby={error ? `${id}-error` : undefined}
            className={`${field} font-mono uppercase tracking-widest placeholder:tracking-widest`} />
        </div>
        <Button type="submit" className="min-h-12 px-8 text-base font-bold">Decode code <ArrowRight className="ml-2 h-5 w-5" /></Button>

        {showPicker && (
          <fieldset className="md:col-span-2">
            <legend className="text-sm font-bold">Your vehicle <span className="font-normal text-muted-foreground">(optional, for a report written for your car)</span></legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <Select value={year} onValueChange={value => { setYear(value); setModel(''); setError(''); }}>
                <SelectTrigger aria-label="Year" className={field}><SelectValue placeholder="Year" /></SelectTrigger>
                <SelectContent className="car-page max-h-72">{carYears().map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={make} onValueChange={value => { setMake(value); setModel(''); setError(''); }}>
                <SelectTrigger aria-label="Make" className={field}><SelectValue placeholder="Make" /></SelectTrigger>
                <SelectContent className="car-page max-h-72">{CAR_MAKES.map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={model} onValueChange={value => { setModel(value); setError(''); }} disabled={!models.data?.length}>
                <SelectTrigger aria-label="Model" className={field}><SelectValue placeholder={models.isLoading ? 'Loading models…' : 'Model'} /></SelectTrigger>
                <SelectContent className="car-page max-h-72">{(models.data ?? []).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="mt-2 text-sm" aria-live="polite">
              {models.isError && <p role="alert" className="text-destructive">The NHTSA model list did not load. You can still decode the code without a vehicle.</p>}
              {models.isSuccess && models.data.length === 0 && <p className="text-muted-foreground">NHTSA lists no {make} models for {year}. Try another year.</p>}
              {(year || make) && <button type="button" onClick={() => { setYear(''); setMake(''); setModel(''); setError(''); }} className="font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">Clear vehicle</button>}
            </div>
          </fieldset>
        )}
        {error && <p id={`${id}-error`} role="alert" className="text-car-amber md:col-span-2">{error}</p>}
      </form>

      <div className="mt-6">
        <p className="text-sm font-bold">Most common codes</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {COMMON_OBD_CODES.map(entry => (
            <li key={entry.code}>
              <Link to={obdCodePath(entry.code, picked)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-secondary px-4 text-sm hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="font-mono font-bold text-primary">{entry.code}</span>
                <span className="text-muted-foreground">{entry.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
