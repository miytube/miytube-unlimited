import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchVideoSearch, isNearMiss, nearMissPatterns, rankNearMissVideos, searchVideos, rankSearchVideos, searchTerms, termFilter, videoSearchPage, type SearchVideo, type VideoSearchClient } from '../../supabase/functions/_shared/videoSearch';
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
describe('Search spelling safety net', () => {
  const hootie = video('Hootie & The Blowfish - Hold My Hand (Official Music Video) [HD]');
  const clientFor = (rows: SearchVideo[], calls: string[][] = []): VideoSearchClient => ({
    from(table) {
      const filters: string[] = []; let offset = 0; calls.push(filters);
      const request = {
        eq() { return request; }, or(filter: string) { filters.push(filter); return request; }, order() { return request; },
        range(start: number) { offset = start; return request; },
        get then() {
          // Stand-in for the database: a row is returned when every word group has one pattern that fits its title.
          const fits = (row: SearchVideo) => filters.every(group => [...group.matchAll(/ilike\."([^"]*)"/g)].some(m => new RegExp(m[1].split('%').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*'), 'i').test(row.title)));
          const data = table === 'uploaded_videos_public' && offset === 0 ? rows.filter(fits) : [];
          const response = Promise.resolve({ data, error: null });
          return response.then.bind(response);
        },
      };
      return { select: () => request };
    },
  });
  test('"howtie and blow fish hold my hand" finds Hootie & The Blowfish - Hold My Hand', async () => {
    const others = [video('Hootie & The Blowfish - Let Her Cry'), video('Hold My Hand - Jess Glynne'), video('Blow the fish horn')];
    const result = await searchVideos(clientFor([hootie, ...others]), 'miytube', 'howtie and blow fish hold my hand');
    assert.deepEqual(result.videos.map(v => v.title), [hootie.title]);
    assert.equal(result.correctedQuery, 'hootie blowfish hold my hand');
  });
  test('a correctly spelled search never uses spelling guesses', async () => {
    const calls: string[][] = [];
    const landis = video('John Landis on Thriller');
    const result = await searchVideos(clientFor([video('John Legend - All of Me'), landis, video('John Legand tribute')], calls), 'miytube', 'john legend');
    assert.deepEqual(result.videos.map(v => v.title), ['John Legend - All of Me']);
    assert.equal(result.correctedQuery, null);
    assert.ok(calls.flat().length > 0 && !calls.flat().some(filter => /ilike\."%[^"%]+%[^"%]+%"/.test(filter)));
  });
  test('one wrong, missing, extra or swapped letter is accepted; two mistakes, a different first letter, short words and numbers are not', () => {
    for (const [typed, word] of [['howtie', 'hootie'], ['jakson', 'jackson'], ['jacksson', 'jackson'], ['micheal', 'michael'], ['beyonse', 'beyonce'], ['jon', 'john'], ['beyonce', 'beyoncé']]) assert.ok(isNearMiss(typed, word), `${typed} → ${word}`);
    for (const [typed, word] of [['legend', 'landis'], ['hendricks', 'hendrix'], ['gold', 'hold'], ['jon', 'jan'], ['john', 'jon'], ['my', 'may'], ['1988', '1989'], ['hootie', 'hootie']]) assert.ok(!isNearMiss(typed, word), `${typed} ≠ ${word}`);
  });
  test('every accepted near miss is covered by a database pattern', () => {
    const fits = (typed: string, title: string) => nearMissPatterns(typed).some(p => new RegExp(p.split('%').join('.*')).test(title));
    for (const [typed, title] of [['howtie', 'hootie'], ['jakson', 'jackson'], ['jacksson', 'jackson'], ['micheal', 'michael'], ['blowfish', 'blow fish'], ['beyonse', 'beyonce'], ['hootiee', 'hootie'], ['hooti', 'hootie']]) assert.ok(fits(typed, title) || title.includes(typed), `${typed} → ${title}`);
    assert.deepEqual(nearMissPatterns('my'), []);
    assert.deepEqual(nearMissPatterns('jon'), ['j%on', 'jo%n']);
    assert.deepEqual(nearMissPatterns('1988'), []);
  });
  test('words typed together or apart still match, and the unrelated stay out', () => {
    const apart = video('Blow Fish Blues');
    assert.deepEqual(rankNearMissVideos([apart, video('Blowing in the Wind')], 'blowfish blues').videos, [apart]);
    assert.deepEqual(rankNearMissVideos([hootie], 'hootie blow fish').videos, [hootie]);
    assert.equal(rankNearMissVideos([video('John Landis on Thriller')], 'john legend').videos.length, 0);
    assert.equal(rankNearMissVideos([video('Michael Jackson - Bad')], 'micheal jakson thriller').videos.length, 0);
  });
  test('videos with more correctly spelled words rank first', () => {
    const close = video('Michael Jackson - Thriller', { created_at: '2020-01-01' }), further = video('Michel Jackson Thriller', { created_at: '2026-01-01' });
    const result = rankNearMissVideos([further, close], 'michael jakson thriller');
    assert.deepEqual(result.videos, [close, further]);
    assert.equal(result.correctedQuery, 'michael jackson thriller');
    assert.equal(rankNearMissVideos([video('Michel Jaxon Thriller')], 'michael jakson thriller').videos.length, 0);
  });
});
