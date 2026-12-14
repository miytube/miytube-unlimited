import { supabase } from '@/integrations/supabase/client';
import type { Vehicle } from './carVehicleInfo';
import { pickRepairWalkthrough, type RepairVideo } from './repairWalkthroughs';
import { REPAIR_JOBS } from '@/data/carGuide';

/** Read all make-matching candidates in bounded batches, not just the homepage feed. */
export async function fetchRepairWalkthroughs(vehicle: Vehicle) {
  const videos: RepairVideo[] = [];
  const pattern = `%${vehicle.make.replace(/[%_\\]/g, '\\$&').replace(/-/g, '%')}%`;
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from('uploaded_videos')
      .select('id,local_id,title,tags,user_id,cloud_url,video_url,thumbnail_url,is_youtube_embed,youtube_video_id')
      .eq('site', 'miytube').or(`title.ilike."${pattern}",tags.cs.{"${vehicle.make}"}`)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + 99);
    if (error) throw error;
    videos.push(...(data ?? []));
    if ((data?.length ?? 0) < 100) break;
  }
  const matches = REPAIR_JOBS.filter(job => job.verdict !== 'shop').map(({ job }) => pickRepairWalkthrough(videos, vehicle, job));
  const ids = [...new Set(matches.flatMap(match => match?.video.user_id ? [match.video.user_id] : []))];
  let creators: Record<string, string> = {};
  let attributionUnavailable = false;
  if (ids.length) {
    const { data, error } = await supabase.from('profiles').select('user_id,channel_name,display_name').in('user_id', ids);
    attributionUnavailable = Boolean(error);
    creators = Object.fromEntries((data ?? []).map(profile => [profile.user_id, profile.channel_name || profile.display_name || 'Creator name unavailable']));
  }
  return { videos, creators, attributionUnavailable };
}