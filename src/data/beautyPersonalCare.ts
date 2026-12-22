// The one list for Beauty & Personal Care. The sidebar group, the landing
// page cards, the routes, the upload choices and the video shelves all read
// it, so none of them can offer a page another misses.
// Cosmetics and Hair are separate main categories and are not listed here.
export const BEAUTY_CATEGORY_SLUG = 'beauty-and-personal-care';
export const BEAUTY_CATEGORY_NAME = 'Beauty & Personal Care';
export const BEAUTY_BASE_PATH = `/${BEAUTY_CATEGORY_SLUG}`;
export const BEAUTY_DESCRIPTION = 'Skincare, fragrance, grooming and nail care videos.';

export interface BeautyShelf {
  slug: string;
  label: string;
  description: string;
}

export const BEAUTY_SHELVES: BeautyShelf[] = [
  { slug: 'skincare', label: 'Skincare', description: 'Skincare routines, products and tips' },
  { slug: 'fragrance', label: 'Fragrance', description: 'Perfume, cologne and fragrance reviews' },
  { slug: 'personal-grooming', label: 'Personal Grooming', description: 'Shaving, grooming and personal care routines' },
  { slug: 'nail-care', label: 'Nail Care', description: 'Manicures, pedicures and nail art' },
];

export const beautyShelfPath = (slug: string) => `${BEAUTY_BASE_PATH}/${slug}`;

export const BEAUTY_GROUP = {
  id: BEAUTY_CATEGORY_SLUG,
  label: BEAUTY_CATEGORY_NAME,
  path: BEAUTY_BASE_PATH,
  subItems: BEAUTY_SHELVES.map((shelf) => ({
    id: `${BEAUTY_CATEGORY_SLUG}-${shelf.slug}`,
    label: shelf.label,
    path: beautyShelfPath(shelf.slug),
  })),
};

export const beautyLinkDescription = (link: { path: string; label: string }): string =>
  BEAUTY_SHELVES.find((shelf) => beautyShelfPath(shelf.slug) === link.path)?.description || `${link.label} videos`;

const slugify = (value?: string | null) =>
  (value || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** The shelf slug a page key such as "beauty-and-personal-care/skincare" names; null when the key is not a Beauty page. */
export const beautyPageShelf = (pageKey: string): string | undefined | null => {
  const key = pageKey.toLowerCase().trim().replace(/^\/+|\/+$/g, '');
  if (key === BEAUTY_CATEGORY_SLUG) return undefined;
  if (!key.startsWith(`${BEAUTY_CATEGORY_SLUG}/`)) return null;
  return key.slice(BEAUTY_CATEGORY_SLUG.length + 1);
};

/**
 * Videos explicitly assigned to Beauty & Personal Care, optionally to one
 * shelf. Tags and look-alike words never count, so Cosmetics, Hair and
 * unrelated "beauty" clips stay on their own pages.
 */
export const filterBeautyVideos = <T extends { category?: string | null; subcategory?: string | null }>(
  videos: T[],
  shelfSlug?: string
): T[] =>
  videos.filter((video) => {
    if (slugify(video.category) !== BEAUTY_CATEGORY_SLUG) return false;
    if (!shelfSlug) return true;
    const subcategory = slugify(video.subcategory);
    return subcategory === shelfSlug || subcategory === `${BEAUTY_CATEGORY_SLUG}-${shelfSlug}`;
  });
