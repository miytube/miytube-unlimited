import { subcategoryMappings } from '@/data/subcategoryMappings';
import {
  sidebarMainCategoryOptions,
  getSidebarMainCategoryRoute,
} from '@/data/sidebarMainCategories';
import { canonicalizeCategoryAssignment } from '@/utils/categoryAssignment';
import {
  LEGENDS_BASE_PATH,
  LEGENDS_CATEGORY_SLUG,
  LEGENDS_SUBCATEGORY_SLUG,
  getLegendBySlug,
} from '@/data/sportsBeginEndLegends';

import {
  MUSIC_LEGENDS_BASE_PATH,
  MUSIC_LEGENDS_CATEGORY_SLUG,
  getMusicLegendBySubcategory,
} from '@/data/musicLegends';

const trimSlashes = (value: string) => value.replace(/^\/+|\/+$/g, '');

const CUSTOM_PAGE_CATEGORIES = new Set(sidebarMainCategoryOptions.map((o) => o.slug));

const CUSTOM_ONLY_CATEGORY_ROUTES = new Set(['soccer-and-football', 'other-sports']);

// These saved watch pages belong to the custom `car-repairs` parent, while
// their videos retain the legacy `cars-repairs` category value. Keep the
// stored assignments intact, but generate the address visitors can actually open.
const CAR_REPAIRS_CUSTOM_SUBCATEGORIES = new Set([
  'air-filters-cabin-and-engine-replacements',
  'air-filters-cabin-replacements',
  'air-filters-engine-replacements',
  'car-repairs-copart-cars-salvage-totaled-junk',
  'windshield-wipers-how-to-replacements',
]);

const knownSidebarSlugs = new Set(sidebarMainCategoryOptions.map((o) => o.slug));

/**
 * Resolve a category slug to the slug actually registered as a sidebar main
 * category. Videos sometimes get persisted with a namespaced prefix (e.g.
 * `sports-tennis` when the real sidebar slug is `tennis`). Without this
 * fallback the breadcrumb link points to a route that no router entry
 * handles, so clicking it appears to "refresh" the page.
 */
const resolveSidebarSlug = (slug: string): string | undefined => {
  if (knownSidebarSlugs.has(slug)) return slug;
  // Try stripping a single-word prefix like "sports-", "music-", etc.
  const dashIdx = slug.indexOf('-');
  if (dashIdx > 0) {
    const tail = slug.slice(dashIdx + 1);
    if (knownSidebarSlugs.has(tail)) return tail;
  }
  return undefined;
};

export const getUploadDestinationRoute = (category?: string, subcategory?: string) => {
  const canonical = canonicalizeCategoryAssignment(category, subcategory);
  const cleanCategory = canonical.category ? trimSlashes(canonical.category) : (category ? trimSlashes(category) : '');
  const cleanSubcategory = canonical.subcategory ? trimSlashes(canonical.subcategory) : (subcategory ? trimSlashes(subcategory) : '');

  if (!cleanCategory) return '/';

  if (cleanCategory === 'cars-repairs') {
    if (!cleanSubcategory) return '/cars/repairs';
    if (CAR_REPAIRS_CUSTOM_SUBCATEGORIES.has(cleanSubcategory)) {
      return `/c/car-repairs/${cleanSubcategory}`;
    }
  }

  // Sports Begins End legends are 3-tier: category -> Legends subcategory ->
  // per-legend watch page. A 2-tier link bounces back to the category hub.
  const rawSubcategory = subcategory ? trimSlashes(subcategory).toLowerCase() : '';
  const legendItem = getLegendBySlug(cleanSubcategory) || getLegendBySlug(rawSubcategory);
  if (cleanCategory === LEGENDS_CATEGORY_SLUG || legendItem) {
    if (legendItem) return `${LEGENDS_BASE_PATH}/${legendItem.slug}`;
    if (cleanSubcategory === LEGENDS_SUBCATEGORY_SLUG) return LEGENDS_BASE_PATH;
  }

  if (cleanCategory === MUSIC_LEGENDS_CATEGORY_SLUG) {
    const artist = getMusicLegendBySubcategory(cleanSubcategory);
    return artist ? `${MUSIC_LEGENDS_BASE_PATH}/${artist.slug}` : MUSIC_LEGENDS_BASE_PATH;
  }
  if (cleanCategory === 'music' && cleanSubcategory === MUSIC_LEGENDS_CATEGORY_SLUG) return MUSIC_LEGENDS_BASE_PATH;

  if (CUSTOM_ONLY_CATEGORY_ROUTES.has(cleanCategory)) {
    return cleanSubcategory ? `/c/${cleanCategory}/${cleanSubcategory}` : `/c/${cleanCategory}`;
  }

  if (cleanCategory === 'college-sports') {
    if (!cleanSubcategory) return '/sports/college';
    if (cleanSubcategory === 'football-bowl-games') return '/sports/college/bowl';
    return `/sports/college/${cleanSubcategory}`;
  }
  if (cleanCategory === 'professional-track-and-field') {
    return cleanSubcategory === 'track-and-field' || cleanSubcategory === 'track-field'
      ? '/sports/track-field/professional/track-field'
      : '/sports/track-field/professional';
  }
  if (cleanCategory === 'track-field' && cleanSubcategory === 'professional-track-and-field') {
    return '/sports/track-field/professional';
  }
  if (cleanCategory === 'racing-sports') {
    if (!cleanSubcategory || cleanSubcategory === 'racing') return '/sports/racing';
    return cleanSubcategory.startsWith('drag-racing')
      ? `/sports/${cleanSubcategory}`
      : `/sports/${cleanSubcategory}`;
  }
  if (
    cleanCategory === 'sports-wnba' ||
    cleanCategory === 'wnba-basketball' ||
    (cleanCategory === 'sports' && ['wnba', 'wnba-basketball', 'sports-wnba-basketball'].includes(cleanSubcategory))
  ) {
    return '/sports/wnba';
  }
  if (cleanCategory === 'cars') {
    const carRepairRoutes: Record<string, string> = {
      'cars-repairs-major': '/cars/repairs/major',
      'cars-repairs-minor': '/cars/repairs/minor',
      'cars-repairs-hacks': '/cars/repairs/hacks',
      'cars-repairs-maintenance': '/cars/repairs/maintenance',
      'cars-repo': '/cars/repo',
    };
    if (cleanSubcategory && carRepairRoutes[cleanSubcategory]) return carRepairRoutes[cleanSubcategory];
  }
  if (cleanCategory === 'nfl' || cleanCategory === 'nfl-football' || cleanCategory === 'sports-nfl') {
    const sub = cleanSubcategory.replace(/^(nfl-football-|nfl-)/, '');
    const nflRoutes: Record<string, string> = {
      games: '/sports/nfl/games', superbowl: '/sports/nfl/superbowl', players: '/sports/nfl/players',
      'east-playoffs': '/sports/nfl/east-playoffs', 'west-playoffs': '/sports/nfl/west-playoffs',
    };
    return nflRoutes[sub] || '/sports/nfl';
  }
  if (['sports-mlb', 'mlb', 'mlb-baseball'].includes(cleanCategory)) {
    // Only exact legacy assignments use built-in shortcuts. New saved pages
    // must not be swallowed merely because their names contain player/playoff.
    if (!cleanSubcategory) return '/sports/mlb';
    const legacyRoutes: Record<string, string> = {
      'mlb-baseball': '/sports/mlb',
      'sports-mlb-baseball': '/sports/mlb',
      'all-mlb-baseball': '/sports/mlb',
      'al-playoffs': '/sports/mlb/al-playoffs',
      'nl-playoffs': '/sports/mlb/nl-playoffs',
      'sports-mlb-playoffs-al': '/sports/mlb/al-playoffs',
      'sports-mlb-playoffs-nl': '/sports/mlb/nl-playoffs',
      'world-series': '/sports/mlb/world-series',
      'sports-mlb-world-series': '/sports/mlb/world-series',
      'mlb-world-series': '/sports/mlb/world-series',
      'mlb-baseball-world-series': '/sports/mlb/world-series',
      players: '/sports/mlb/players',
      'sports-mlb-players': '/sports/mlb/players',
      'mlb-players': '/sports/mlb/players',
    };
    return legacyRoutes[cleanSubcategory] || `/c/mlb-baseball/${cleanSubcategory}`;
  }
  if (cleanCategory === 'news' && cleanSubcategory === 'news-and-politics') {
    return '/news';
  }
  if (cleanCategory === 'stocks' && cleanSubcategory.includes('gmatrader')) {
    // GmaTrader uploads carry subcategory "gmatrader-videos", but the real
    // watch page lives one level deeper under the GmaTrader hub.
    if (cleanSubcategory.includes('video')) return '/c/stocks/gmatrader-nasdaq-futures-markets/gmatrader-videos';
    return '/c/stocks/gmatrader-nasdaq-futures-markets';
  }
  if (cleanCategory === 'travel-events') {
    const citiesRoutes = new Set(['cities', 'towns', 'cities-towns', 'travel-cities', 'travel-events-cities-towns', 'travel-cities-towns']);
    if (cleanSubcategory && citiesRoutes.has(cleanSubcategory)) return '/travel-events/cities-towns';
    if (cleanSubcategory === 'nightlife') return '/travel/nightlife';
    if (!cleanSubcategory) return '/travel-events';
  }
  if (!cleanSubcategory) {
    const resolvedNoSub = resolveSidebarSlug(cleanCategory);
    if (resolvedNoSub) {
      return getSidebarMainCategoryRoute(resolvedNoSub) || `/${resolvedNoSub}`;
    }
    return `/${cleanCategory}`;
  }


  const nestedStaticRoute = `/${cleanCategory}/${cleanSubcategory}`;
  if (subcategoryMappings[nestedStaticRoute] || subcategoryMappings[nestedStaticRoute.slice(1)]) {
    return nestedStaticRoute;
  }

  if (subcategoryMappings[`/${cleanSubcategory}`]) return `/${cleanSubcategory}`;
  if (subcategoryMappings[cleanSubcategory]) return cleanSubcategory.startsWith('/') ? cleanSubcategory : `/${cleanSubcategory}`;

  if (cleanSubcategory.startsWith(`${cleanCategory}/`)) return `/${cleanSubcategory}`;
  if (cleanSubcategory.startsWith(`${cleanCategory}-`)) {
    const shortenedSubcategory = cleanSubcategory.slice(cleanCategory.length + 1);
    const shortenedRoute = `/${cleanCategory}/${shortenedSubcategory}`;
    if (subcategoryMappings[shortenedRoute] || subcategoryMappings[shortenedRoute.slice(1)]) {
      return shortenedRoute;
    }
    if (CUSTOM_PAGE_CATEGORIES.has(cleanCategory)) return `/c/${cleanCategory}/${cleanSubcategory}`;
    return `/${cleanCategory}/${cleanSubcategory}`;
  }

  // Admin-created sidebar watch pages live under /c/ when no static watch route
  // exists. This keeps dynamic pages like NBA Championship Finals available,
  // while static pages like /comedy/roasts keep their real watch-page URL.
  if (CUSTOM_PAGE_CATEGORIES.has(cleanCategory)) {
    return `/c/${cleanCategory}/${cleanSubcategory}`;
  }

  // Fall back to the sidebar main-category route so links generated for
  // namespaced category slugs (e.g. "sports-tennis") still resolve to the
  // actual page ("/c/tennis") instead of an unrouted /sports-tennis URL.
  const resolvedSlug = resolveSidebarSlug(cleanCategory);
  if (resolvedSlug) {
    const baseRoute = getSidebarMainCategoryRoute(resolvedSlug) || `/${resolvedSlug}`;
    return cleanSubcategory ? `${baseRoute}/${cleanSubcategory}` : baseRoute;
  }

  return `/${cleanCategory}/${cleanSubcategory}`;
};
