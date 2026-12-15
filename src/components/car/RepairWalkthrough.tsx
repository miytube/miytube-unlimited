import type { Vehicle } from '@/lib/carVehicleInfo';
import { pickRepairWalkthrough, repairVideoSource, repairYouTubeId, repairWatchpageUrl, type RepairVideo } from '@/lib/repairWalkthroughs';

interface Props {
  vehicle: Vehicle;
  repair: string;
  videos: RepairVideo[];
  creators: Record<string, string>;
  loading: boolean;
  failed: boolean;
  retry: () => void;
}
const linkClass = 'inline-flex min-h-11 items-center rounded-md border border-primary/40 px-3 py-2 text-sm font-semibold text-primary underline underline-offset-4';

export function RepairWalkthrough({ vehicle, repair, videos, creators, loading, failed, retry }: Props) {
  const match = pickRepairWalkthrough(videos, vehicle, repair);
  const watchpageUrl = repairWatchpageUrl(repair);
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  return (
    <section aria-label={`${repair} video walkthrough`} className="mt-4 space-y-3 border-t border-border pt-4">
      <h4 className="text-sm font-semibold">Step-by-Step Video Walkthrough</h4>
      {watchpageUrl && <a href={watchpageUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>View {repair.toLowerCase()} videos on MiyTube</a>}
      {loading ? <p role="status" className="text-sm text-muted-foreground">Finding MiyTube repair videos…</p> : failed ? (
        <div role="alert" className="text-sm"><p>Repair videos could not load. This does not mean no video exists.</p><button type="button" onClick={retry} className={linkClass}>Retry video search</button></div>
      ) : match ? (
        <>
          <p className="text-sm text-muted-foreground">{match.exact ? `Matches ${name}` : `${vehicle.make} repair walkthrough — not an exact year/model match. Confirm the procedure fits your vehicle.`}</p>
          <div className="aspect-video overflow-hidden rounded-md bg-black">
            {repairYouTubeId(match.video) ? <iframe title={match.video.title} src={`https://www.youtube.com/embed/${repairYouTubeId(match.video)}`} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" /> : (
              <video aria-label={match.video.title} src={repairVideoSource(match.video) ?? undefined} poster={match.video.thumbnail_url ?? undefined} controls playsInline preload="none" className="h-full w-full" />
            )}
          </div>
          <p className="text-sm font-semibold">{match.video.title}</p>
          <p className="text-sm text-muted-foreground">Creator: {creators[match.video.user_id ?? ''] || 'Creator name unavailable'}</p>
          <a href={match.watchUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>Watch &amp; Tip Creator on MiyTube.com</a>
          <p className="text-xs text-muted-foreground">Tips are optional and available for eligible creators on MiyTube.</p>
        </>
      ) : (
        <div className="space-y-3 rounded-md border border-border bg-secondary/40 p-3">
          <p className="text-sm text-muted-foreground">No matching walkthrough yet. Know how to do {repair.toLowerCase()} on a {name}? Mechanics and owners: upload your own repair video to MiyTube.com and earn optional viewer tips.</p>
          <div className="flex flex-wrap gap-2">
            <a href="https://miytube.com/upload" target="_blank" rel="noopener noreferrer" className={linkClass}>Upload your repair video</a>
            {!watchpageUrl && <a href="https://miytube.com/cars/repairs" target="_blank" rel="noopener noreferrer" className={linkClass}>View general how-to videos</a>}
          </div>
        </div>
      )}
    </section>
  );
}