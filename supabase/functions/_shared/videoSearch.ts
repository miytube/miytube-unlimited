// Shared by the public search page and edge function; never expand artist names with AI.
export const VIDEO_SEARCH_PAGE_SIZE = 20;
export type VideoSearchSort = 'relevance' | 'newest' | 'views';
export interface SearchVideo {
  id: string;
  local_id?: string | null;
  title: string;
  description?: string | null;
  file_name?: string | null;
  tags?: string[] | null;
  category?: string | null;
  subcategory?: string | null;
  created_at: string;
  views?: number | null;
  thumbnail_url?: string | null;
  cloud_url?: string | null;
  video_url?: string | null;
  duration?: string | null;
  source?: 'upload' | 'music';
}
interface SearchResponse { data: SearchVideo[] | null; error: { message: string } | null }
interface SearchRequest extends PromiseLike<SearchResponse> {
  eq(field: string, value: string): SearchRequest;
  or(filter: string): SearchRequest;
  order(field: string, options: { ascending: boolean }): SearchRequest;
  range(start: number, end: number): SearchRequest;
}
export interface VideoSearchClient {
  from(table: 'uploaded_videos_public' | 'music_videos'): { select(columns: '*'): SearchRequest };
}
const generic = new Set(['the', 'and', 'for', 'with', 'from', 'official', 'video', 'videos', 'audio', 'lyrics', 'lyric', 'hd', '4k', 'mp4']);
export const normalizeSearchText = (value: unknown) => String(value || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function searchTerms(query: string) {
  const words = normalizeSearchText(query).split(' ').filter(Boolean);
  const meaningful = words.filter(word => !generic.has(word));
  return [...new Set(meaningful.length ? meaningful : words)];
}
export function termFilter(term: string, fields: string[]) {
  const literal = term.replace(/[\\%_]/g, '\\$&').replace(/"/g, '\\"');
  return fields.map(field => `${field}.ilike."%${literal}%"`).join(',');
}
function contains(text: string, term: string) {
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(term)) return text.includes(term);
  return (` ${text} `).includes(` ${term} `);
}
export function rankSearchVideos(videos: SearchVideo[], query: string, sort: VideoSearchSort = 'relevance') {
  const terms = searchTerms(query);
  const phrase = normalizeSearchText(query);
  if (!terms.length) return [];
  return videos.map(video => {
    const title = normalizeSearchText(video.title);
    const filename = normalizeSearchText(video.file_name);
    const secondary = normalizeSearchText(`${video.description || ''} ${(video.tags || []).join(' ')}`);
    const primary = `${title} ${filename}`;
    const all = `${primary} ${secondary}`;
    // A name like John Landis in Music Legends is NOT a John Legend match.
    const matches = terms.every(term => contains(all, term));
    const exact = contains(title, phrase) || contains(filename, phrase);
    const score = (exact ? 10_000 : 0) + terms.filter(term => contains(primary, term)).length * 100;
    return { video, matches, score };
  }).filter(item => item.matches).sort((a, b) => {
    if (sort === 'relevance' && a.score !== b.score) return b.score - a.score;
    if (sort === 'views' && (a.video.views || 0) !== (b.video.views || 0)) return (b.video.views || 0) - (a.video.views || 0);
    return b.video.created_at.localeCompare(a.video.created_at) || a.video.id.localeCompare(b.video.id);
  }).map(item => item.video);
}
export async function fetchVideoSearch(client: VideoSearchClient, site: string, query: string, category?: string, sort: VideoSearchSort = 'relevance') {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  async function read(table: 'uploaded_videos_public' | 'music_videos') {
    const rows: SearchVideo[] = [];
    let offset = 0;
    while (true) {
      let request = client.from(table).select('*').eq('site', site);
      if (category) request = request.eq('category', category);
      const fields = ['title', 'description', ...(table === 'uploaded_videos_public' ? ['file_name'] : [])];
      // Each OR is one word across fields; successive ORs are ANDed by PostgREST.
      for (const term of terms) {
        const tag = (value: string) => JSON.stringify(value.replace(/[{}]/g, ' '));
        request = request.or(`${termFilter(term, fields)},tags.cs.{${tag(term)}},tags.cs.{${tag(query.trim())}}`);
      }
      const { data, error } = await request.order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + 499);
      if (error) throw new Error(error.message);
      if (!data?.length) break;
      rows.push(...data.map(video => ({ ...video, source: table === 'music_videos' ? 'music' as const : 'upload' as const })));
      // A server cap can shorten a successful batch; only an empty batch ends the search.
      offset += data.length;
    }
    return rows;
  }
  const [uploads, music] = await Promise.all([read('uploaded_videos_public'), read('music_videos')]);
  return rankSearchVideos([...uploads, ...music], query, sort);
}
export function videoSearchPage(videos: SearchVideo[], requestedPage: number, size = VIDEO_SEARCH_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(videos.length / size));
  const page = Math.min(totalPages, Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  return { videos: videos.slice((page - 1) * size, page * size), page, totalPages, total: videos.length };
}
