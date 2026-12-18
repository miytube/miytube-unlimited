import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { searchVideos, videoSearchPage } from '../_shared/videoSearch.ts';

const input = z.object({
  query: z.string().trim().min(1).max(500),
  limit: z.number().int().min(1).max(50).default(20),
  page: z.number().int().min(1).max(1_000_000).default(1),
  category: z.string().trim().min(1).max(200).optional(),
  sortBy: z.enum(['relevance', 'newest', 'views']).default('relevance'),
  site: z.literal('miytube').default('miytube'),
});
serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return respond({ error: 'Use POST to search.' }, 405);
  let body: unknown;
  try { body = await req.json(); } catch { return respond({ error: 'Invalid JSON request.' }, 400); }
  const parsed = input.safeParse(body);
  if (!parsed.success) return respond({ error: 'Invalid search request.', details: parsed.error.flatten().fieldErrors }, 400);
  try {
    const { query, category, sortBy, site, page, limit } = parsed.data;
    // Public metadata only, using the anon client and public upload view; no paid AI call.
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!);
    const found = await searchVideos(client, site, query, category, sortBy);
    const result = videoSearchPage(found.videos, page, limit);
    return respond({
      videos: result.videos.filter(video => video.source === 'upload').map(video => ({ ...video, id: video.local_id || video.id })),
      musicVideos: result.videos.filter(video => video.source === 'music'),
      searchIntent: found.correctedQuery || query, correctedQuery: found.correctedQuery, detectedCategory: category || null,
      totalResults: result.total, page: result.page, totalPages: result.totalPages,
    });
  } catch (error) {
    console.error('Video search failed:', error);
    return respond({ error: 'Videos could not be loaded. Please try again.' }, 500);
  }
});
