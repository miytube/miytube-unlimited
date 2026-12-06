import { subcategoryMappings } from '@/data/subcategoryMappings';
import { sidebarMainCategoryOptions, sidebarMainCategorySlugs } from '@/data/sidebarMainCategories';
import { normalizeCategoryValue } from '@/utils/normalizeCategory';
import {
  MUSIC_LEGENDS_ALPHABETICAL,
  MUSIC_LEGENDS_CATEGORY_SLUG,
  MUSIC_LEGENDS_NAME,
  getMusicLegendBySubcategory,
} from '@/data/musicLegends';

export interface CanonicalCategoryAssignment {
  category?: string;
  subcategory?: string;
}

interface KnownSubcategoryAssignment {
  parent: string;
  parentName: string;
  child: string;
  route: string;
  title: string;
  aliases: Set<string>;
}

const normalizeRoute = (value?: string | null): string | undefined =>
  normalizeCategoryValue(value?.replace(/^\/+|\/+$/g, ''));

const buildKnownSubcategories = (): KnownSubcategoryAssignment[] => {
  const seen = new Set<string>();

  return Object.entries(subcategoryMappings).flatMap(([rawKey, info]) => {
    const parent = normalizeRoute(info.parent.route) || normalizeCategoryValue(info.parent.name);
    const normalizedKey = normalizeRoute(rawKey);
    if (!parent || !normalizedKey) return [];

    const routeParts = rawKey.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
    let child = routeParts.length > 1 ? normalizeCategoryValue(routeParts[routeParts.length - 1]) : undefined;
    if (!child && normalizedKey.startsWith(`${parent}-`)) {
      child = normalizedKey.slice(parent.length + 1);
    }
    child = child || normalizeCategoryValue(info.title);
    if (!child) return [];

    const key = `${parent}/${child}`;
    if (seen.has(key)) return [];
    seen.add(key);

    const aliases = new Set(
      [
        rawKey,
        rawKey.replace(/^\/+|\/+$/g, ''),
        normalizedKey,
        `${parent}-${child}`,
        `${parent}/${child}`,
        child,
        info.title,
      ]
        .map(normalizeRoute)
        .filter(Boolean) as string[]
    );

    return [{ parent, parentName: info.parent.name, child, route: normalizedKey, title: info.title, aliases }];
  });
};

const knownSubcategories = buildKnownSubcategories();
const knownParentSlugs = new Set(knownSubcategories.map((row) => row.parent));

const getCategoryRouteAliases = (category?: string): Set<string> => {
  const normalizedCategory = normalizeCategoryValue(category);
  const aliases = new Set<string>();
  if (!normalizedCategory) return aliases;

  aliases.add(normalizedCategory);
  const sidebarCategory = sidebarMainCategoryOptions.find((option) =>
    normalizeCategoryValue(option.slug) === normalizedCategory ||
    normalizeCategoryValue(option.name) === normalizedCategory
  );
  const sidebarRoute = normalizeRoute(sidebarCategory?.route);
  if (sidebarRoute) aliases.add(sidebarRoute);

  for (const [rawKey, info] of Object.entries(subcategoryMappings)) {
    if (normalizeCategoryValue(info.title) === normalizedCategory) {
      const mappingRoute = normalizeRoute(rawKey);
      if (mappingRoute) aliases.add(mappingRoute);
    }
  }

  // A mid-level page (e.g. "NFL" under Sports) is itself a subcategory row.
  // Treat it as a parent so its own child pages show up in the picker.
  for (const row of knownSubcategories) {
    if (
      row.child === normalizedCategory ||
      row.route === normalizedCategory ||
      normalizeCategoryValue(row.title) === normalizedCategory ||
      row.aliases.has(normalizedCategory)
    ) {
      aliases.add(row.route);
      aliases.add(row.child);
    }
  }

  return aliases;
};

const resolveSidebarCategorySlug = (value?: string): string | undefined => {
  const normalized = normalizeCategoryValue(value);
  if (!normalized) return undefined;
  const directAliases: Record<string, string> = {
    'sports-nba': 'nba-basketball',
    'sports-nba-basketball': 'nba-basketball',
    'nba': 'nba-basketball',
    'nba-basketbaall': 'nba-basketball',
    'sports-soccer': 'soccer-and-football',
    'soccer-football': 'soccer-and-football',
    'soccer-and-football': 'soccer-and-football',
      'travel': 'travel-events',
      'travel-and-events': 'travel-events',
  };
  if (directAliases[normalized]) return directAliases[normalized];
  if (sidebarMainCategorySlugs.has(normalized)) return normalized;

  const dashIdx = normalized.indexOf('-');
  if (dashIdx > 0) {
    const tail = normalized.slice(dashIdx + 1);
    if (sidebarMainCategorySlugs.has(tail)) return tail;
  }

  return normalized;
};

const resolveUniqueSubcategoryAlias = (value?: string): KnownSubcategoryAssignment | undefined => {
  const normalized = normalizeCategoryValue(value);
  if (!normalized || knownParentSlugs.has(normalized)) return undefined;

  const matches = knownSubcategories.filter((row) => row.aliases.has(normalized));
  const uniqueKeys = new Set(matches.map((row) => `${row.parent}/${row.child}`));
  return uniqueKeys.size === 1 ? matches[0] : undefined;
};

// Reserved top-level categories whose slug must NEVER be re-mapped to a
// nested subcategory (e.g. 'shorts' is its own /shorts feed, NOT /funny/shorts).
const RESERVED_TOP_LEVEL_CATEGORIES = new Set(['shorts', 'fails']);

const CAR_REPAIR_TEXT = /\b(wrecked|rebuild|rebuilt|repair|repairs|mechanic|engine|transmission|flood\s+damaged?|damage[d]?|salvage|restoration|restore)\b/i;

const inferCarsMajorRepairSubcategory = (values: Array<string | null | undefined>): string | undefined => {
  const text = values.filter(Boolean).join(' ');
  return CAR_REPAIR_TEXT.test(text) ? 'cars-repairs-major' : undefined;
};

export const canonicalizeCategoryAssignment = (
  category?: string | null,
  subcategory?: string | null,
  textHints: Array<string | null | undefined> = []
): CanonicalCategoryAssignment => {
  // Music Legends uploads keep their own category and the picked artist's slug;
  // an artist name must never be re-filed under a look-alike page elsewhere.
  if (normalizeCategoryValue(category) === MUSIC_LEGENDS_CATEGORY_SLUG) {
    return {
      category: MUSIC_LEGENDS_CATEGORY_SLUG,
      subcategory: getMusicLegendBySubcategory(subcategory)?.slug || normalizeCategoryValue(subcategory),
    };
  }

  const normalizedCategory = resolveSidebarCategorySlug(category ?? undefined);
  const inferredSubcategory = normalizedCategory === 'autos-vehicles'
    ? inferCarsMajorRepairSubcategory([subcategory, ...textHints])
    : undefined;
  const rawNormalizedSubcategory = normalizeCategoryValue(subcategory) || inferredSubcategory;
  const subcategoryAliasesByParent: Record<string, Record<string, string>> = {
    comedy: {
      'roasts-and-jokes': 'roasts',
      'roasts-and-jokes-and-events': 'roasts',
      'roasts-jokes': 'roasts',
      'roasts-jokes-events': 'roasts',
      'comedy-roasts': 'roasts',
      'comedy-roasts-jokes': 'roasts',
      'comedy-roasts-jokes-events': 'roasts',
    },
    'travel-events': {
      'cities': 'cities-towns',
      'towns': 'cities-towns',
      'travel-cities': 'cities-towns',
      'travel-events-cities-towns': 'cities-towns',
      'travel-cities-towns': 'cities-towns',
      'cities-and-towns': 'cities-towns',
    },
    foods: {
      'cooking-and-food-preparation': 'cooking',
      'cooking-food-preparation': 'cooking',
    },
  };
  const normalizedSubcategory = normalizedCategory && rawNormalizedSubcategory
    ? subcategoryAliasesByParent[normalizedCategory]?.[rawNormalizedSubcategory] || rawNormalizedSubcategory
    : rawNormalizedSubcategory;

  // Mathematics is presented as a top-level page and upload choice, while its
  // existing videos remain stored under the original Education / Math bucket.
  // Specific Mathematics sub-pages (e.g. Algorithms and Computation) keep
  // their own subcategory so their watch page shows the upload.
  if (normalizedCategory === 'mathematics') {
    if (!normalizedSubcategory || ['math', 'mathematics', 'maths'].includes(normalizedSubcategory)) {
      return { category: 'education', subcategory: 'math' };
    }
    return { category: 'mathematics', subcategory: normalizedSubcategory };
  }
  // NFL is a mid-level hub under Sports. Its generic child slugs (e.g. "games")
  // must never be re-mapped to another section like Kids Content / Games.
  if (normalizedCategory === 'nfl' || normalizedCategory === 'nfl-football' || normalizedCategory === 'sports-nfl') {
    const sub = normalizedSubcategory;
    if (!sub || ['games', 'nfl', 'football', 'game'].includes(sub)) {
      return { category: normalizedCategory, subcategory: 'nfl-games' };
    }
    return { category: normalizedCategory, subcategory: sub };
  }
  const categoryIsReserved = !!normalizedCategory && RESERVED_TOP_LEVEL_CATEGORIES.has(normalizedCategory);

  // Sidebar label "Cars & Vehicles" points at /autos-vehicles, but every
  // dedicated car page (repairs, hacks, drifting, …) lives under /cars.
  // When the user picks autos-vehicles together with a car-specific
  // subcategory, route it to the cars parent so the chosen watch page
  // actually displays the upload.
  const AUTOS_TO_CARS = normalizedCategory === 'autos-vehicles' &&
    normalizedSubcategory &&
    (normalizedSubcategory.startsWith('cars-') || knownSubcategories.some(
      (row) => row.parent === 'cars' && row.aliases.has(normalizedSubcategory)
    ) || knownSubcategories.some(
      (row) => row.parent === 'cars-repairs' && row.aliases.has(normalizedSubcategory)
    ));
  const effectiveCategory = AUTOS_TO_CARS ? 'cars' : normalizedCategory;

  if (effectiveCategory && normalizedSubcategory) {
    if (categoryIsReserved) {
      return { category: effectiveCategory, subcategory: normalizedSubcategory };
    }

    const childUnderParent = knownSubcategories.find(
      (row) => row.parent === effectiveCategory && row.aliases.has(normalizedSubcategory)
    );
    if (childUnderParent) {
      return { category: effectiveCategory, subcategory: childUnderParent.child };
    }

    const categoryAsLeaf = resolveUniqueSubcategoryAlias(effectiveCategory);
    if (categoryAsLeaf && categoryAsLeaf.aliases.has(normalizedSubcategory)) {
      return { category: categoryAsLeaf.parent, subcategory: categoryAsLeaf.child };
    }

    const userPickedValidParent =
      sidebarMainCategorySlugs.has(effectiveCategory) ||
      knownParentSlugs.has(effectiveCategory);
    if (!userPickedValidParent) {
      const leafFromSub = resolveUniqueSubcategoryAlias(normalizedSubcategory);
      if (leafFromSub && leafFromSub.parent !== effectiveCategory) {
        return { category: leafFromSub.parent, subcategory: leafFromSub.child };
      }
    }

    return { category: effectiveCategory, subcategory: normalizedSubcategory };

  }

  if (categoryIsReserved) {
    return { category: normalizedCategory, subcategory: normalizedSubcategory };
  }

  const leafFromCategory = resolveUniqueSubcategoryAlias(normalizedCategory);
  if (leafFromCategory) {
    return { category: leafFromCategory.parent, subcategory: leafFromCategory.child };
  }

  const leafFromSubcategory = resolveUniqueSubcategoryAlias(normalizedSubcategory);
  if (!normalizedCategory && leafFromSubcategory) {
    return { category: leafFromSubcategory.parent, subcategory: leafFromSubcategory.child };
  }

  return { category: normalizedCategory, subcategory: normalizedSubcategory };
};

export const getKnownParentCategoryOptions = (): { id: string; name: string }[] => {
  const options = new Map<string, { id: string; name: string }>();
  for (const row of knownSubcategories) {
    if (!options.has(row.parent)) {
      options.set(row.parent, { id: row.parent, name: row.parentName });
    }
  }

  // Mid-level hubs that are themselves subcategory rows but should also be
  // selectable as parent categories in the upload form.
  const midLevelParents: { id: string; name: string }[] = [
    { id: 'mathematics', name: 'Mathematics' },
    { id: 'nfl', name: 'NFL' },
    { id: 'nfl-football', name: 'NFL Football' },
    { id: MUSIC_LEGENDS_CATEGORY_SLUG, name: MUSIC_LEGENDS_NAME },
  ];
  for (const parent of midLevelParents) {
    if (!options.has(parent.id)) {
      options.set(parent.id, parent);
    }
  }

  return Array.from(options.values());
};

export const getKnownSubcategoryOptionsForParent = (category?: string): { id: string; name: string }[] => {
  const normalizedParent = normalizeCategoryValue(category);
  // Music Legends lists its artists straight from the shared roster.
  if (normalizedParent === MUSIC_LEGENDS_CATEGORY_SLUG) {
    return MUSIC_LEGENDS_ALPHABETICAL.map((item) => ({ id: item.slug, name: item.name }));
  }

  const parentRoutes = getCategoryRouteAliases(category);
  if (parentRoutes.size === 0) return [];

  const options = new Map<string, { id: string; name: string }>();
  if (normalizedParent === 'fails') {
    options.set('fails', { id: 'fails', name: 'Fails / Epic Fails' });
  }
  if (normalizedParent === 'music') {
    options.set(MUSIC_LEGENDS_CATEGORY_SLUG, { id: MUSIC_LEGENDS_CATEGORY_SLUG, name: MUSIC_LEGENDS_NAME });
  }
  let foundNewParent = true;

  // Include direct children and every nested watch page beneath them. This
  // mirrors the sidebar hierarchy without maintaining a second upload list.
  while (foundNewParent) {
    foundNewParent = false;
    for (const row of knownSubcategories) {
      if (!parentRoutes.has(row.parent)) continue;
      if (!options.has(row.child)) {
        options.set(row.child, { id: row.child, name: row.title });
      }

      if (!parentRoutes.has(row.route)) {
        parentRoutes.add(row.route);
        foundNewParent = true;
      }
    }
  }

  return Array.from(options.values()).sort((a, b) => a.name.localeCompare(b.name));
};