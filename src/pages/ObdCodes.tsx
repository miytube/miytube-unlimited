import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Car } from 'lucide-react';
import { CarPageHead } from '@/components/car/CarPageHead';
import { CodeSearch } from '@/components/car/CodeSearch';
import { usePageSEO } from '@/hooks/usePageSEO';
import { CAR_BASE_PATH, parseVehicleParams } from '@/lib/carVehicleInfo';
import { OBD_SEVERITIES, SEVERITY_META } from '@/lib/obdCodes';
import { severityClass } from '@/pages/ObdCodeReport';

/** Check Engine Codes: look up any OBD-II trouble code, with or without a vehicle. */
export default function ObdCodes() {
  const [search] = useSearchParams();
  const vehicle = parseVehicleParams(search.get('year') ?? undefined, search.get('make') ?? undefined, search.get('model') ?? undefined);

  usePageSEO({
    title: 'Check Engine Codes | OBD-II Trouble Code Decoder | MiyTube',
    description: 'Type the code from your scanner, like P0420 or P0300, to see what it means, how serious it is, whether you can fix it yourself, what it costs and how to fix it.',
    path: '/codes',
  });

  return (
    <main className="car-page min-h-screen bg-background px-5 pb-16 sm:px-8">
      <CarPageHead />
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-4 py-5">
        <Link to="/" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> MiyTube</Link>
        <Link to={CAR_BASE_PATH} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><Car className="h-4 w-4" /> CarVehicleInfo</Link>
      </header>

      <div className="mx-auto max-w-4xl">
        <section className="pb-8 pt-6">
          <p className="car-eyebrow flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" /> OBD-II trouble code decoder</p>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">Check Engine Codes, <span className="text-primary">Decoded.</span></h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground">Type the code from your scanner. See what it means, how serious it is, whether you can fix it yourself, and what it should cost.</p>
        </section>

        <section aria-label="Decode a trouble code" className="car-panel p-5 sm:p-7">
          <CodeSearch id="codes" initialVehicle={vehicle} />
        </section>

        <section aria-labelledby="codes-severity" className="mt-10">
          <h2 id="codes-severity" className="text-xl font-bold">How serious is it?</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {OBD_SEVERITIES.map(level => (
              <li key={level} className="rounded-lg border border-border bg-card p-5">
                <span className={`inline-flex rounded-full border px-3 py-1 text-sm font-bold ${severityClass[SEVERITY_META[level].tone]}`}>{SEVERITY_META[level].label}</span>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{SEVERITY_META[level].meaning}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">No scanner yet? Most parts stores read codes for free, and a Bluetooth OBD-II scanner plugs in under the dashboard.</p>
        </section>
      </div>
    </main>
  );
}
