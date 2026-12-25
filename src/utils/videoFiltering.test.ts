/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { filterVideosBySubcategory, filterVideosByMusicGenre } from './videoFiltering';
import type { UploadedVideo } from '@/context/UploadedVideosContext';
import { canonicalizeCategoryAssignment, getKnownParentCategoryOptions } from './categoryAssignment';
import { getSubcategoryOptionsForCategory } from './subcategoryOptions';
import { getUploadDestinationRoute } from './categoryRoute';
import { subcategoryMappings } from '@/data/subcategoryMappings';
import { debateWatchRoute, debateWatchSlug, debateWatchTitle } from '@/data/subcategoryMappings/debate';

const makeVideo = (over: Partial<UploadedVideo> & { id: string }): UploadedVideo =>
  ({
    title: over.title || over.id,
    category: '',
    subcategory: '',
    tags: [],
    ...over,
  }) as unknown as UploadedVideo;

describe('subcategory filtering integrity', () => {
  test('custom MLB pages retain their destinations instead of keyword shortcuts', () => {
    const slugs = [
      'mlb-al-nl-baseball-retired-players-coaches-not-active-lifest',
      'mlb-al-playoffs-best-of-3',
      'mlb-nl-playoffs-best-of-5',
      'future-world-series-coaches-interviews',
    ];
    for (const category of ['sports-mlb', 'mlb', 'mlb-baseball', 'MLB Baseball']) {
      for (const slug of slugs) {
        assert.equal(getUploadDestinationRoute(category, slug), `/c/mlb-baseball/${slug}`);
      }
    }
  });
  test('exact legacy MLB assignments still open their built-in pages', () => {
    const destinations = {
      players: '/sports/mlb/players',
      'sports-mlb-players': '/sports/mlb/players',
      'al-playoffs': '/sports/mlb/al-playoffs',
      'nl-playoffs': '/sports/mlb/nl-playoffs',
      'sports-mlb-world-series': '/sports/mlb/world-series',
      'world-series': '/sports/mlb/world-series',
      'sports-mlb-baseball': '/sports/mlb',
    };
    for (const [slug, route] of Object.entries(destinations)) {
      assert.equal(getUploadDestinationRoute('sports-mlb', slug), route);
    }
    assert.equal(getUploadDestinationRoute('sports-mlb'), '/sports/mlb');
  });
  test('NFL players includes current and legacy uploads without games, AFL or unrelated tags', () => {
    const videos = [
      makeVideo({ id: 'current', category: 'nfl', subcategory: 'players' }),
      makeVideo({ id: 'legacy', category: 'sports-nfl', subcategory: 'players' }),
      makeVideo({ id: 'games', category: 'nfl', subcategory: 'nfl-games', tags: ['nfl players', 'sports-nfl-players'] }),
      makeVideo({ id: 'afl', category: 'nfl', subcategory: 'afl-players' }),
      makeVideo({ id: 'nba', category: 'nba', subcategory: 'players' }),
      makeVideo({ id: 'news', category: 'news', subcategory: 'players', tags: ['quarterback'] }),
    ];
    for (const key of ['sports/nfl/players', 'sports-nfl-players']) {
      assert.deepEqual(filterVideosBySubcategory(videos, 'NFL Players & Coaches', key).map(v => v.id), ['current', 'legacy']);
    }
    assert.equal(getUploadDestinationRoute('nfl', 'players'), '/sports/nfl/players');
    assert.equal(getUploadDestinationRoute('sports-nfl', 'players'), '/sports/nfl/players');
  });
  test('neighboring player shelves keep league assignments separate on all aliases', () => {
    const videos = ['nfl', 'nba', 'mlb', 'nhl', 'wnba', 'afl'].flatMap(league => [
      makeVideo({ id: league, category: league, subcategory: 'players' }),
      makeVideo({ id: `${league}-old`, category: `sports-${league}`, subcategory: 'players' }),
      makeVideo({ id: `${league}-game`, category: league, subcategory: 'games', tags: [`sports-${league}-players`] }),
    ]);
    videos.push(makeVideo({ id: 'afl-under-nfl', category: 'nfl', subcategory: 'afl-players' }));
    for (const league of ['nba', 'mlb', 'nhl', 'wnba', 'afl']) {
      const expected = [league, `${league}-old`, ...(league === 'afl' ? ['afl-under-nfl'] : [])];
      for (const key of [`sports/${league}/players`, `sports-${league}-players`, ...(league === 'afl' ? ['sports/nfl/afl-players'] : [])]) {
        assert.deepEqual(filterVideosBySubcategory(videos, `${league.toUpperCase()} Players & Coaches`, key).map(v => v.id), expected);
      }
    }
  });
  test('Alternative Pop & Electropop keeps its own page and stays off Alternative, Others', () => {
    assert.deepEqual(canonicalizeCategoryAssignment('Music', 'Alternative Pop & Electropop'), {
      category: 'music', subcategory: 'alternative-pop-and-electropop',
    });
    const videos = [
      makeVideo({ id: 'electropop', category: 'music', subcategory: 'alternative-pop-and-electropop' }),
      makeVideo({ id: 'others', category: 'music', subcategory: 'alternative' }),
    ];
    assert.deepEqual(
      filterVideosBySubcategory(videos, 'Alternative Pop & Electropop', 'music/alternative-pop-and-electropop').map((v) => v.id),
      ['electropop'],
    );
    assert.deepEqual(filterVideosByMusicGenre(videos, 'alternative').map((v) => v.id), ['others']);
  });
  test('both Calisthenics upload batches reach both watchpage aliases without unrelated workouts', () => {
    const videos = [
      makeVideo({ id: 'earlier', category: 'fitness-and-workout', subcategory: 'fitness-calisthenics' }),
      makeVideo({ id: 'newer', category: 'fitness-and-workout', subcategory: 'calisthenics-workout' }),
      makeVideo({ id: 'yoga', category: 'fitness-and-workout', subcategory: 'fitness-yoga-workout', tags: ['calisthenics'] }),
      makeVideo({ id: 'weights', category: 'fitness-and-workout', subcategory: 'fitness-weight-lifting' }),
    ];
    for (const key of ['physical-fitness/calisthenics', 'fitness/calisthenics', 'physical-fitness-calisthenics', 'fitness-calisthenics']) {
      assert.deepEqual(filterVideosBySubcategory(videos, 'Calisthenics Workout', key).map((v) => v.id), ['earlier', 'newer']);
    }
  });
  test('Streets & Night Life includes current and legacy Travel assignments and links to its watch page', () => {
    const videos = [
      makeVideo({ id: 'current', category: 'travel-events', subcategory: 'nightlife' }),
      makeVideo({ id: 'legacy', category: 'travel', subcategory: 'nightlife' }),
      makeVideo({ id: 'clubs', category: 'travel-events', subcategory: 'night-clubs' }),
    ];
    assert.deepEqual(
      filterVideosBySubcategory(videos, 'Streets & Night Life', 'travel/nightlife').map((v) => v.id),
      ['current', 'legacy'],
    );
    assert.equal(getUploadDestinationRoute('travel-events', 'nightlife'), '/travel/nightlife');
    assert.equal(getUploadDestinationRoute('Travel & Events', 'Nightlife'), '/travel/nightlife');
  });
  test('Debate uploads retain their category and reach the requested watchpage', () => {
    assert.ok(getKnownParentCategoryOptions().some((option) => option.id === 'debate'));
    const choices = getSubcategoryOptionsForCategory('debate');
    assert.ok(choices.some((option) => option.id === debateWatchSlug));
    assert.deepEqual(canonicalizeCategoryAssignment('Debate', debateWatchTitle), {
      category: 'debate', subcategory: debateWatchSlug,
    });
    assert.equal(getUploadDestinationRoute('Debate', debateWatchTitle), debateWatchRoute);
  });

  test('Car Repairs breadcrumbs open every saved custom watchpage with its exact title', () => {
    const pages = {
      'air-filters-engine-replacements': 'Air Filters (engine replacements)',
      'air-filters-cabin-replacements': 'Air Filters (cabin replacements)',
      'air-filters-cabin-and-engine-replacements': 'Air Filters (cabin & engine replacements)',
      'car-repairs-copart-cars-salvage-totaled-junk': 'Car Repairs (copart cars, salvage, totaled, Junk)',
      'windshield-wipers-how-to-replacements': 'Windshield Wipers (how to, replacements)',
    };
    for (const [slug, title] of Object.entries(pages)) {
      const route = `/c/car-repairs/${slug}`;
      assert.equal(getUploadDestinationRoute('cars-repairs', slug), route);
      assert.equal(getUploadDestinationRoute('car-repairs', slug), route);
      assert.equal(subcategoryMappings[route]?.title, title);
    }
    assert.equal(getUploadDestinationRoute('cars-repairs'), '/cars/repairs');
  });

  test('Debate watchpage only includes its assigned debates, never other politics or sports', () => {
    const videos = [
      makeVideo({ id: 'governors', category: 'debate', subcategory: debateWatchSlug }),
      makeVideo({ id: 'attorneys', category: 'Debate', subcategory: debateWatchTitle }),
      makeVideo({ id: 'other-debate', category: 'debate', subcategory: 'other-topic' }),
      makeVideo({ id: 'politics', category: 'news', subcategory: 'politics', tags: ['debate', debateWatchRoute.slice(1)] }),
      makeVideo({ id: 'sports', category: 'college-sports', subcategory: 'football', tags: ['debate'] }),
    ];
    assert.deepEqual(filterVideosBySubcategory(videos, debateWatchTitle, debateWatchRoute.slice(1)).map((v) => v.id), ['governors', 'attorneys']);
    assert.deepEqual(filterVideosBySubcategory(videos, 'Debate', 'debate').map((v) => v.id), ['governors', 'attorneys', 'other-debate']);
  });
  test('a tag containing "State" never matches the /statues page', () => {
    const football = makeVideo({
      id: 'fresno-state',
      title: 'Fresno State Bulldogs vs. San Diego State Aztecs Week 7 Condensed Game',
      category: 'college-sports',
      subcategory: 'football',
      tags: ['Fresno State Bulldogs', 'miytube'],
    });
    const senator = makeVideo({
      id: 'senator',
      title: 'Minnesota state senator interview',
      category: 'news',
      subcategory: 'politics',
      tags: ['state', 'senator'],
    });
    const result = filterVideosBySubcategory(
      [football, senator],
      'Statues, Sculpture, Effigy',
      'statues'
    );
    assert.deepEqual(result.map((v) => v.id), []);
  });

  test('genuine statue and sculpture videos still land on /statues', () => {
    const gallery = makeVideo({
      id: 'gallery',
      title: 'A Gallery of Impressive Sculptures',
      category: 'history',
      subcategory: 'statues-and-sculpture',
      tags: ['statues', 'sculpture', 'gallery'],
    });
    const singular = makeVideo({
      id: 'singular',
      title: 'Statue tour',
      category: 'history',
      subcategory: 'statue',
      tags: ['statue'],
    });
    const result = filterVideosBySubcategory(
      [gallery, singular],
      'Statues, Sculpture, Effigy',
      'statues'
    );
    assert.deepEqual(result.map((v) => v.id), ['gallery', 'singular']);
  });

  test('college football stays on its own college football page', () => {
    const football = makeVideo({
      id: 'washington-state',
      title: 'Washington State vs. Oregon State FULL GAME HIGHLIGHTS',
      category: 'college-sports',
      subcategory: 'football',
      tags: ['Washington State', 'Oregon State', 'miytube'],
    });
    const result = filterVideosBySubcategory(
      [football],
      'College Football',
      'sports/college/football'
    );
    assert.equal(result.length, 1);
  });
});
