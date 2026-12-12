import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowLeft, Car, CheckCircle2, OctagonAlert, Search, Upload, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CarPageHead } from '@/components/car/CarPageHead';
import { StoreMenu } from '@/components/car/StoreMenu';
import { useUploadedVideos, type UploadedVideo } from '@/context/UploadedVideosContext';
import { usePageSEO } from '@/hooks/usePageSEO';
import { filterVideosByCategory } from '@/utils/videoFiltering';
import { CAR_BASE_PATH, CAR_REPAIR_CATEGORIES } from '@/lib/carVehicleInfo';
import { fetchObdReport } from '@/lib/obdCodeApi';
import {
  OBD_BASE_PATH, SEVERITY_META, isValidObdCode, normalizeObdCode, parseObdCauses, parseObdSteps, parseObdVehicleSlug,
  partsStoreLinks, pickCodeVideos, type ObdSeverity, type SeverityTone,
} from '@/lib/obdCodes';

export const severityClass: Record<SeverityTone, string> = {
  safe: 'border-car-emerald/50 bg-car-emerald/10 text-car-emerald',
  soon: 'border-car-amber/50 bg-car-amber/10 text-car-amber',
  stop: 'border-destructive/60 bg-destructive/10 text-destructive',
};
const severityIcon: Record<SeverityTone, typeof Car> = { safe: CheckCircle2, soon: AlertTriangle, stop: OctagonAlert };
const card = 'rounded-lg border border-border bg-card p-5 sm:p-6';

function TopVideo({ video }: { video: UploadedVideo }) {
  return (
    <div>
      <div className="aspect-video overflow-hidden rounded-lg border border-border bg-black">
        {video.isYouTubeEmbed && video.youtubeId ? (
          <iframe src={`https://www.youtube.com/embed/${video.youtubeId}`} title={video.title} loading="lazy" allowFullScreen
            allow="accelerometer; encrypted-media; picture-in-picture" className="h-full w-full" />
        ) : video.cloudUrl ? (
          <video src={video.cloudUrl} poster={video.thumbnail} controls preload="none" playsInline className="h-full w-full" />
        ) : (
          <Link to={`/watch?v=${video.id}`}><img src={video.thumbnail} alt={video.title} className="h-full w-full object-cover" /></Link>
        )}
      </div>
      <Link to={`/watch?v=${video.id}`} className="mt-3 block text-lg font-bold hover:text-primary">{video.title}</Link>
    </div>
  );
}

function Walkthroughs({ code, component, vehicleName }: { code: string; component: string | null; vehicleName: string }) {
  const { uploadedVideos, isLoading } = useUploadedVideos();
  const videos = useMemo(
    () => pickCodeVideos(uploadedVideos, filterVideosByCategory(uploadedVideos, 'car-repairs', CAR_REPAIR_CATEGORIES), code, component),
    [uploadedVideos, code, component],
  );
  const [top, ...related] = videos;
  const searchPath = `/search?q=${encodeURIComponent([code, vehicleName].filter(Boolean).join(' '))}`;

  return (
    <section aria-labelledby="code-videos" className={card}>
      <h2 id="code-videos" className="text-xl font-bold">Watch Repair Walkthroughs on MiyTube</h2>
      {top ? (
        <div className="mt-4 space-y-5">
          <TopVideo video={top} />
          {related.length > 0 && (
            <ul className="flex gap-3 overflow-x-auto pb-2" aria-label="More repair videos">
              {related.map(video => (
                <li key={video.id} className="w-44 shrink-0">
                  <Link to={`/watch?v=${video.id}`} className="group block">
                    <img src={video.thumbnail} alt="" loading="lazy" width={320} height={180} className="aspect-video w-full rounded-md border border-border object-cover" />
                    <span className="mt-2 line-clamp-2 text-sm font-semibold group-hover:text-primary">{video.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Button asChild variant="outline" className="min-h-11"><Link to={searchPath}><Search className="mr-2 h-4 w-4" /> Search MiyTube for {code} videos</Link></Button>
        </div>
      ) : isLoading ? (
        <p className="mt-3 text-muted-foreground" role="status">Looking for repair videos…</p>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-primary/50 bg-primary/5 p-5">
          <p className="text-lg font-semibold">Know how to fix code {code}? Upload your repair walkthrough to MiyTube.com and get tipped by viewers!</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild className="min-h-11 font-bold"><Link to={`/upload/video?tag=${code}`}><Upload className="mr-2 h-4 w-4" /> Upload a {code} walkthrough</Link></Button>
            <Button asChild variant="outline" className="min-h-11"><Link to="/cars/repairs"><Wrench className="mr-2 h-4 w-4" /> Browse car repair videos</Link></Button>
          </div>
        </div>
      )}
    </section>
  );
}

/** The diagnostic report for one trouble code, written once and then read from the saved copy. */
export default function ObdCodeReport() {
  const params = useParams();
  const code = normalizeObdCode(params.code ?? '');
  const vehicle = parseObdVehicleSlug(params.vehicle);
  const valid = isValidObdCode(code) && (!params.vehicle || vehicle !== null);

  const report = useQuery({
    queryKey: ['obd-code', code, vehicle?.slug ?? null],
    queryFn: () => fetchObdReport(code, vehicle),
    enabled: valid,
    staleTime: Infinity,
    retry: false,
  });
  const data = report.data;
  const vehicleName = data?.vehicle_label ? data.vehicle_label.replace(/^\d{4}\s+/, '') : '';

  usePageSEO({
    title: data ? `${code}: ${data.title}${data.vehicle_label ? ` (${data.vehicle_label})` : ''} | Check Engine Codes | MiyTube` : `${code || 'Trouble code'} | Check Engine Codes | MiyTube`,
    description: data
      ? `What ${code} means${data.vehicle_label ? ` on a ${data.vehicle_label}` : ''}: ${SEVERITY_META[data.severity as ObdSeverity]?.label ?? ''}. Likely causes, DIY and shop cost, and step-by-step fix.`
      : 'Look up an OBD-II trouble code: meaning, severity, likely causes, repair cost and how to fix it.',
  });

  const severity = data ? SEVERITY_META[data.severity as ObdSeverity] ?? SEVERITY_META.Moderate : null;
  const SeverityIcon = severity ? severityIcon[severity.tone] : null;
  const causes = parseObdCauses(data?.common_causes);
  const steps = parseObdSteps(data?.diagnostic_steps_markdown);
  const vehicleForStores = vehicle && vehicleName ? { year: vehicle.year, make: vehicle.make, model: vehicleName.slice(vehicle.make.length).trim() || vehicleName } : null;

  return (
    <main className="car-page min-h-screen bg-background px-5 pb-16 sm:px-8">
      <CarPageHead />
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-4 py-5">
        <Link to={OBD_BASE_PATH} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Check Engine Codes</Link>
        <Link to={CAR_BASE_PATH} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><Car className="h-4 w-4" /> CarVehicleInfo</Link>
      </header>

      <div className="mx-auto max-w-4xl">
        {!valid ? (
          <section className="py-16 text-center">
            <h1 className="text-3xl font-bold">Code not found</h1>
            <p className="mt-3 text-muted-foreground">A trouble code is a letter (P, B, C or U) followed by four characters, like P0420.</p>
            <Button asChild className="mt-6 min-h-12"><Link to={OBD_BASE_PATH}>Look up a code</Link></Button>
          </section>
        ) : report.isPending ? (
          <section className="py-16 text-center" role="status">
            <p className="font-mono text-5xl font-extrabold text-primary">{code}</p>
            <p className="mt-4 text-lg font-semibold">Building your report…</p>
            <p className="mt-2 text-muted-foreground">The first lookup of a code takes a few seconds. After that it opens instantly.</p>
          </section>
        ) : report.isError || !data || !severity || !SeverityIcon ? (
          <section className="py-16 text-center">
            <p className="font-mono text-5xl font-extrabold text-primary">{code}</p>
            <p role="alert" className="mt-4 text-lg">{report.error instanceof Error ? report.error.message : 'The report for that code could not be loaded.'}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => report.refetch()} className="min-h-12">Try again</Button>
              <Button asChild variant="outline" className="min-h-12"><Link to={OBD_BASE_PATH}>Look up another code</Link></Button>
            </div>
          </section>
        ) : (
          <div className="space-y-6 pt-4">
            <section>
              <p className="car-eyebrow">Check engine code{data.vehicle_label ? ` · ${data.vehicle_label}` : ''}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <h1 className="font-mono text-5xl font-extrabold tracking-tight text-primary sm:text-6xl">{code}</h1>
                <span className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-base font-bold ${severityClass[severity.tone]}`}>
                  <SeverityIcon className="h-5 w-5" aria-hidden="true" /> {severity.label}
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold leading-snug sm:text-3xl">{data.title}</p>
              <p className="mt-3 text-muted-foreground">{severity.meaning}</p>
            </section>

            <section aria-labelledby="code-verdict" className={card}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="code-verdict" className="text-xl font-bold">DIY or certified repair shop?</h2>
                <span className={`inline-flex rounded-full border px-3 py-1 text-sm font-bold ${data.requires_certified_shop ? severityClass.stop : severityClass.safe}`}>
                  {data.requires_certified_shop ? 'Certified shop recommended' : 'A home mechanic can do this'}
                </span>
              </div>
              {data.shop_verdict_reason && <p className="mt-3 leading-relaxed text-muted-foreground">{data.shop_verdict_reason}</p>}
              {data.diy_difficulty && (
                <div className="mt-4">
                  <p className="text-sm font-bold">DIY difficulty: {data.diy_difficulty} out of 10</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${data.diy_difficulty * 10}%` }} />
                  </div>
                </div>
              )}
            </section>

            <Walkthroughs code={code} component={data.repair_component} vehicleName={vehicleName} />

            <div className="grid gap-6 md:grid-cols-2">
              <section aria-labelledby="code-causes" className={card}>
                <h2 id="code-causes" className="text-xl font-bold">Top likely causes</h2>
                <ol className="mt-4 space-y-3">
                  {causes.map((entry, index) => (
                    <li key={entry.cause} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">{index + 1}</span>
                      <span><span className="font-semibold">{entry.cause}</span>{entry.parts && <span className="block text-sm text-muted-foreground">Needs: {entry.parts}</span>}</span>
                    </li>
                  ))}
                </ol>
              </section>
              <section aria-labelledby="code-cost" className={card}>
                <h2 id="code-cost" className="text-xl font-bold">Estimated repair cost</h2>
                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-secondary p-4"><dt className="text-sm text-muted-foreground">Do it yourself</dt><dd className="mt-1 text-2xl font-extrabold text-car-emerald">{data.estimated_diy_cost ?? 'Varies'}</dd></div>
                  <div className="rounded-lg border border-border bg-secondary p-4"><dt className="text-sm text-muted-foreground">Repair shop</dt><dd className="mt-1 text-2xl font-extrabold text-car-amber">{data.estimated_shop_cost ?? 'Varies'}</dd></div>
                </dl>
                <p className="mt-3 text-sm text-muted-foreground">Typical US ranges. Your price depends on the cause, the car and local labor rates.</p>
              </section>
            </div>

            <section aria-labelledby="code-steps" className={card}>
              <h2 id="code-steps" className="text-xl font-bold">Step-by-step fix</h2>
              <ol className="mt-4 space-y-3">
                {steps.map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{index + 1}</span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="code-tools" className={card}>
              <h2 id="code-tools" className="text-xl font-bold">Get the tools and parts</h2>
              <p className="mt-2 text-muted-foreground">A Bluetooth OBD-II scanner reads and clears codes from your phone, so you can confirm the fix worked.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <StoreMenu label="Shop OBD-II Bluetooth scanners" links={partsStoreLinks('OBD2 Bluetooth scanner')} />
                {data.repair_component && <StoreMenu label={`Shop ${data.repair_component}`} links={partsStoreLinks(data.repair_component, vehicleForStores)} />}
              </div>
            </section>

            <p className="text-sm leading-relaxed text-muted-foreground">This report is general guidance written with AI and saved for every driver who looks up {code}. It is not a diagnosis of your car. Confirm the cause with a scan tool or a certified shop before buying parts.</p>
            <Button asChild variant="outline" className="min-h-12"><Link to={OBD_BASE_PATH}>Look up another code</Link></Button>
          </div>
        )}
      </div>
    </main>
  );
}
