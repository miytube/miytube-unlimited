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
// ---- Spelling safety net: runs only when the exact search finds nothing. ----
// One typing mistake per word (wrong, missing, extra or swapped letter), plus words typed apart or
// together ("blow fish" / "blowfish"). Numbers and one- or two-letter words are never guessed.
const FUZZY_MIN_LENGTH = 4;
const FUZZY_TERM_CAP = 8;
const isWord = (term: string) => /^\p{L}+$/u.test(term) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(term);
const canGuess = (term: string) => term.length >= FUZZY_MIN_LENGTH && isWord(term);
// Three-letter words are only ever completed with one missing letter ("jon" → "john").
const canComplete = (term: string) => term.length === 3 && isWord(term);
const foldAccents = (term: string) => term.normalize('NFD').replace(/\p{M}+/gu, '');
export function isNearMiss(typedWord: string, titleWord: string) {
  if (typedWord === titleWord || !canGuess(titleWord) || !(canGuess(typedWord) || canComplete(typedWord))) return false;
  const typed = foldAccents(typedWord), word = foldAccents(titleWord);
  if (typed === word) return true;
  if (typed[0] !== word[0]) return false;
  const gap = typed.length - word.length;
  if (Math.abs(gap) > 1 || (canComplete(typedWord) && gap !== -1)) return false;
  let i = 0;
  while (i < typed.length && i < word.length && typed[i] === word[i]) i++;
  if (gap === 0) return typed.slice(i + 1) === word.slice(i + 1) || (typed[i] === word[i + 1] && typed[i + 1] === word[i] && typed.slice(i + 2) === word.slice(i + 2));
  return gap > 0 ? typed.slice(i + 1) === word.slice(i) : typed.slice(i) === word.slice(i + 1);
}
// Database patterns wide enough to fetch every title a one-mistake word could mean; the ranking verifies each.
export function nearMissPatterns(term: string) {
  if (!canGuess(term) && !canComplete(term)) return [];
  const patterns: string[] = [];
  for (let i = 1; i < term.length; i++) patterns.push(`${term.slice(0, i)}%${term.slice(i)}`);
  if (canGuess(term)) for (let i = 1; i < term.length - 1; i++) patterns.push(`${term.slice(0, i)}%${term.slice(i + 2)}`);
  return [...new Set(patterns)];
}
export function rankNearMissVideos(videos: SearchVideo[], query: string, sort: VideoSearchSort = 'relevance') {
  const terms = searchTerms(query);
  if (!terms.length) return { videos: [] as SearchVideo[], correctedQuery: null as string | null };
  const ranked = videos.map(video => {
    const primary = normalizeSearchText(`${video.title} ${video.file_name || ''} ${(video.tags || []).join(' ')}`);
    const all = `${primary} ${normalizeSearchText(video.description)}`;
    const words = [...new Set(primary.split(' ').filter(Boolean))];
    const read: string[] = [];
    let exact = 0, guessed = 0;
    for (let i = 0; i < terms.length; i++) {
      const term = terms[i];
      const joined = i + 1 < terms.length ? term + terms[i + 1] : '';
      if (contains(all, term)) { read.push(term); exact++; continue; }
      if (joined && words.includes(joined)) { read.push(joined); guessed++; i++; continue; }
      let found = '';
      if (canGuess(term)) for (let cut = 2; cut <= term.length - 2 && !found; cut++) {
        const apart = `${term.slice(0, cut)} ${term.slice(cut)}`;
        if (contains(primary, apart)) found = apart;
      }
      if (!found) found = words.find(word => isNearMiss(term, word)) || '';
      if (found) { read.push(found); guessed++; continue; }
      const joinedWord = joined && words.find(word => isNearMiss(joined, word));
      if (joinedWord) { read.push(joinedWord); guessed++; i++; continue; }
      return null;
    }
    return guessed ? { video, score: exact * 100 - guessed, correctedQuery: read.join(' ') } : null;
  }).filter((item): item is { video: SearchVideo; score: number; correctedQuery: string } => !!item).sort((a, b) => {
    if (sort === 'relevance' && a.score !== b.score) return b.score - a.score;
    if (sort === 'views' && (a.video.views || 0) !== (b.video.views || 0)) return (b.video.views || 0) - (a.video.views || 0);
    return b.video.created_at.localeCompare(a.video.created_at) || a.video.id.localeCompare(b.video.id);
  });
  // The suggestion names the reading shared by the most results (best-ranked first on a tie).
  const counts = new Map<string, number>();
  for (const item of ranked) counts.set(item.correctedQuery, (counts.get(item.correctedQuery) || 0) + 1);
  const correctedQuery = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return { videos: ranked.map(item => item.video), correctedQuery };
}
async function readSearchRows(client: VideoSearchClient, site: string, category: string | undefined, wordFilters: (table: 'uploaded_videos_public' | 'music_videos') => string[]) {
  async function read(table: 'uploaded_videos_public' | 'music_videos') {
    const rows: SearchVideo[] = [];
    let offset = 0;
    while (true) {
      let request = client.from(table).select('*').eq('site', site);
      if (category) request = request.eq('category', category);
      // Each OR is one word across fields; successive ORs are ANDed by PostgREST.
      for (const filter of wordFilters(table)) request = request.or(filter);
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
  return [...uploads, ...music];
}
const searchFields = (table: 'uploaded_videos_public' | 'music_videos') => ['title', 'description', 'video_search_tags', ...(table === 'uploaded_videos_public' ? ['file_name'] : [])];
export async function fetchVideoSearch(client: VideoSearchClient, site: string, query: string, category?: string, sort: VideoSearchSort = 'relevance') {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  const rows = await readSearchRows(client, site, category, table => terms.map(term => termFilter(term, searchFields(table))));
  return rankSearchVideos(rows, query, sort);
}
export interface VideoSearchResult { videos: SearchVideo[]; correctedQuery: string | null }
// Exact matches always win; near-miss spellings are tried only when there are none.
export async function searchVideos(client: VideoSearchClient, site: string, query: string, category?: string, sort: VideoSearchSort = 'relevance'): Promise<VideoSearchResult> {
  const exact = await fetchVideoSearch(client, site, query, category, sort);
  const terms = searchTerms(query);
  if (exact.length || !terms.some(term => canGuess(term) || canComplete(term))) return { videos: exact, correctedQuery: null };
  const rows = await readSearchRows(client, site, category, table => terms.map((term, index) => {
    const guesses = index < FUZZY_TERM_CAP ? nearMissPatterns(term).flatMap(pattern => ['title', 'video_search_tags'].map(field => `${field}.ilike."%${pattern}%"`)) : [];
    return [termFilter(term, searchFields(table)), ...guesses].join(',');
  }));
  return rankNearMissVideos(rows, query, sort);
}
export function videoSearchPage(videos: SearchVideo[], requestedPage: number, size = VIDEO_SEARCH_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(videos.length / size));
  const page = Math.min(totalPages, Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  return { videos: videos.slice((page - 1) * size, page * size), page, totalPages, total: videos.length };
}
