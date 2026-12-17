import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchVideoSearch, rankSearchVideos, searchTerms, termFilter, videoSearchPage, type SearchVideo, type VideoSearchClient } from '../../supabase/functions/_shared/videoSearch';
const video = (title: string, extra: Partial<SearchVideo> = {}): SearchVideo => ({ id: title, title, created_at: '2026-01-01', ...extra });
describe('Video search integrity', () => {
  test('exact John Legend outranks recent all-word mentions and rejects unrelated John/legends', () => {
    const matches = rankSearchVideos([
      video('John Landis on Thriller', { category: 'music-legends', created_at: '2026-12-17' }),
      video('John interviews a legend', { created_at: '2026-12-16' }),
      video('John Legend - All of Me', { created_at: '2025-01-01' }),
      video('League of Legends'), video('Mike Johnson'),
    ], 'john legend');
    assert.deepEqual(matches.map(v => v.title), ['John Legend - All of Me', 'John interviews a legend']);
  });
  test('all terms must match independently, not repeated hits on one word', () => {
    assert.equal(rankSearchVideos([video('John live', { description: 'John John John' })], 'john legend').length, 0);
  });
  test('matches case, punctuation, filename, exact tags, and non-Latin titles', () => {
    assert.equal(rankSearchVideos([video('John-Legend — All of Me')], 'JOHN LEGEND').length, 1);
    assert.equal(rankSearchVideos([video('All of Me', { file_name: 'John_Legend_All_of_Me.mp4' })], 'John Legend').length, 1);
    assert.equal(rankSearchVideos([video('All of Me', { tags: ['John Legend'] })], 'John Legend').length, 1);
    assert.equal(rankSearchVideos([video('周杰倫演唱會')], '周杰倫').length, 1);
  });
  test('mixed-case multiword tags match lowercase full names and constituent words', () => {
    const clip = video('All of Me', { tags: ['John Legend'] });
    for (const query of ['john legend', 'john', 'legend', 'JOHN LEGEND']) {
      assert.deepEqual(rankSearchVideos([clip], query), [clip]);
    }
  });
  test('article substring filters retain wildcard delimiters and escape only user text', () => {
    assert.equal(termFilter('legend', ['title']), 'title.ilike."%legend%"');
    assert.equal(termFilter('100%', ['title']), 'title.ilike."%100\\%%"');
  });
  test('generic media terms do not exclude actual artist matches', () => {
    assert.deepEqual(searchTerms('The Beatles official video'), ['beatles']);
  });
  test('sort choices remain newest or most viewed with deterministic ties', () => {
    const videos = [video('John Legend A', { views: 80, created_at: '2025-01-01' }), video('John Legend B', { views: 4, created_at: '2026-01-01' })];
    assert.equal(rankSearchVideos(videos, 'John Legend', 'newest')[0].title, 'John Legend B');
    assert.equal(rankSearchVideos(videos, 'John Legend', 'views')[0].title, 'John Legend A');
  });
  test('more than 200 matching videos remain reachable in 20-video pages', () => {
    const matches = rankSearchVideos(Array.from({ length: 251 }, (_, n) => video(`John Legend ${n}`, { id: String(n) })), 'John Legend');
    const last = videoSearchPage(matches, 13);
    assert.equal(last.total, 251); assert.equal(last.videos.length, 11); assert.equal(last.totalPages, 13);
    assert.equal(new Set(Array.from({ length: 13 }, (_, n) => videoSearchPage(matches, n + 1).videos).flat().map(v => v.id)).size, 251);
  });
  test('invalid and out-of-range pages clamp without hiding matches', () => {
    const matches = [video('John Legend')];
    for (const page of [0, -1, NaN, 99999]) assert.equal(videoSearchPage(matches, page).page, 1);
  });
  test('SQL filter text quotes syntax and escapes wildcard characters', () => {
    assert.equal(termFilter('a%,(b)', ['title']), 'title.ilike."%a\\%,(b)%"');
  });
  test('database batches continue after a shortened response and every term/site/category is applied', async () => {
    const calls: { table: string; filters: string[]; offset: number }[] = [];
    const client: VideoSearchClient = {
      from(table) {
        const call = { table, filters: [] as string[], offset: 0 }; calls.push(call);
        const request = {
          eq(field: string, value: string) { call.filters.push(`${field}=${value}`); return request; },
          or(filter: string) { call.filters.push(filter); return request; },
          order() { return request; }, range(start: number) { call.offset = start; return request; },
          get then() {
            const data = table === 'uploaded_videos_public' && call.offset < 3 ? [video(`John Legend ${call.offset}`)] : [];
            const response = Promise.resolve({ data, error: null });
            return response.then.bind(response);
          },
        };
        return { select: () => request };
      },
    };
    const matches = await fetchVideoSearch(client, 'miytube', 'John Legend', 'music');
    assert.equal(matches.length, 3);
    assert.deepEqual(calls.filter(c => c.table === 'uploaded_videos_public').map(c => c.offset), [0, 1, 2, 3]);
    for (const call of calls) {
      assert.ok(call.filters.includes('site=miytube')); assert.ok(call.filters.includes('category=music'));
      const wordFilters = call.filters.filter(f => f.includes('.ilike.'));
      assert.equal(wordFilters.length, 2);
      assert.ok(wordFilters.every(f => f.includes('video_search_tags.ilike.')));
      assert.ok(!wordFilters.some(f => f.includes('tags.cs.')));
      if (call.table === 'music_videos') assert.ok(!call.filters.join(' ').includes('file_name'));
    }
  });
  test('database errors are not misreported as no results', async () => {
    const request = { eq() { return request; }, or() { return request; }, order() { return request; }, range() { return request; }, get then() { const response = Promise.resolve({ data: null, error: { message: 'Search unavailable' } }); return response.then.bind(response); } };
    await assert.rejects(fetchVideoSearch({ from: () => ({ select: () => request }) }, 'miytube', 'John Legend'), /Search unavailable/);
  });
});
