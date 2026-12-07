import { getSidebarMainCategoryRoute, sidebarMainCategoryOptions } from '@/data/sidebarMainCategories';

// One rule for where an admin-saved page attaches in the sidebar. The sidebar,
// the Swimming page, Create Page, sidebar search and the video category
// pickers all call these helpers, so a page can't be placed by one and missed
// by another.

export interface SidebarLeaf {
  id: string;
  label: string;
  path: string;
}

export interface SidebarItem extends SidebarLeaf {
  subItems?: SidebarLeaf[];
}

export interface SidebarGroupLink extends SidebarLeaf {
  subItems?: SidebarItem[];
}

export interface SavedPage {
  id: string;
  name: string;
  slug: string;
}

export interface SavedCategory extends SavedPage {
  subcategories: Array<SavedPage & { watch_pages: SavedPage[] }>;
}

const matchKey = (value: string) =>
  (value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const lastPathSegment = (path: string) => {
  const segments = (path || '').split('?')[0].replace(/^\//, '').split('/').filter(Boolean);
  return segments[segments.length - 1] || '';
};

const normalizePath = (path: string) => path.replace(/\/+$/, '').toLowerCase();
const normalizeLabel = (label: string) => label.trim().toLowerCase().replace(/\s+/g, ' ');

/** True when a saved main category belongs to this sidebar group. */
export const savedCategoryMatchesLink = (
  category: { slug: string; name: string },
  link: { label: string; path: string }
): boolean => {
  const mappedRoute = getSidebarMainCategoryRoute(category.slug);
  if (mappedRoute && mappedRoute === link.path) return true;
  const slugKey = matchKey(category.slug);
  const nameKey = matchKey(category.name);
  const labelKey = matchKey(link.label);
  if (slugKey && slugKey === matchKey(lastPathSegment(link.path))) return true;
  if (nameKey && nameKey === labelKey) return true;
  return !!slugKey && slugKey === labelKey;
};

/** The saved main category whose pages this sidebar group shows. */
export const findSavedCategoryForLink = <T extends { slug: string; name: string }>(
  link: { label: string; path: string },
  tree: T[]
): T | undefined => tree.find((category) => savedCategoryMatchesLink(category, link));

/** The sidebar group that shows this saved main category's pages, if any. */
export const findLinkForSavedCategory = <L extends { label: string; path: string }>(
  category: { slug: string; name: string },
  links: L[],
  tree: Array<{ slug: string; name: string }>
): L | undefined =>
  links.find((link) => findSavedCategoryForLink(link, tree)?.slug === category.slug);

const isRedundantWatchPage = (sub: SavedPage, watch: SavedPage) =>
  sub.slug.toLowerCase() === watch.slug.toLowerCase() ||
  sub.name.trim().toLowerCase() === watch.name.trim().toLowerCase();

/** Saved pages this group shows beyond its built-in links. */
export const getAttachedSavedPages = (link: SidebarGroupLink, tree: SavedCategory[]): SidebarLeaf[] => {
  const category = findSavedCategoryForLink(link, tree);
  if (!category) return [];
  const existing = (link.subItems || []).flatMap((item) => [item, ...(item.subItems || [])]);
  const seenPaths = new Set(existing.map((item) => normalizePath(item.path)));
  const seenLabels = new Set(existing.map((item) => normalizeLabel(item.label)));
  const extras: SidebarLeaf[] = [];
  const add = (item: SidebarLeaf) => {
    const pathKey = normalizePath(item.path);
    const labelKey = normalizeLabel(item.label);
    if (seenPaths.has(pathKey) || seenLabels.has(labelKey)) return;
    seenPaths.add(pathKey);
    seenLabels.add(labelKey);
    extras.push(item);
  };
  category.subcategories.forEach((sub) => {
    // Always link through /c/: built-in routes such as /sports/:category are
    // claimed by landing pages first and would show the wrong screen.
    const subPath = `/c/${category.slug}/${sub.slug}`;
    const isHiddenSub = sub.slug === 'main';
    if (!isHiddenSub) add({ id: `cc-${sub.id}`, label: sub.name, path: subPath });
    sub.watch_pages.forEach((watch) => {
      if (isRedundantWatchPage(sub, watch)) return;
      if (seenLabels.has(normalizeLabel(watch.name))) return;
      add({
        id: `cc-w-${watch.id}`,
        label: isHiddenSub ? watch.name : `${sub.name} • ${watch.name}`,
        path: `${subPath}/${watch.slug}`,
      });
    });
  });
  return extras;
};

/** The group with its saved pages added after its built-in links. */
export const attachSavedPages = <L extends SidebarGroupLink>(link: L, tree: SavedCategory[]): L => {
  const extras = getAttachedSavedPages(link, tree);
  if (extras.length === 0) return link;
  return { ...link, subItems: [...(link.subItems || []), ...extras] };
};

/** Slug and name for a new saved category that will attach to this group. */
export const newSavedCategoryForLink = (link: { label: string; path: string }): { slug: string; name: string } => {
  const mapped = sidebarMainCategoryOptions.find(
    (option) => getSidebarMainCategoryRoute(option.slug) === link.path
  );
  if (mapped) return { slug: mapped.slug, name: mapped.name };
  return { slug: matchKey(lastPathSegment(link.path)) || matchKey(link.label), name: link.label };
};

export interface SidebarParentOption {
  /** Slug of the saved main category the page will be filed under. */
  slug: string;
  name: string;
  /** Sidebar section heading, shown to tell same-named groups apart. */
  section?: string;
  /** False when visitors can only reach it through search. */
  inSidebar: boolean;
  customCategoryId?: string;
}

/**
 * Parents Create Page may offer: every group the sidebar renders first, then
 * saved categories no group shows (reachable by search only).
 */
export const getSidebarParentOptions = (
  sections: Array<{ title: string; links: SidebarGroupLink[] }>,
  tree: Array<{ id: string; slug: string; name: string }>
): SidebarParentOption[] => {
  const bySlug = new Map<string, SidebarParentOption>();
  sections.forEach((section) => {
    section.links.forEach((link) => {
      const saved = findSavedCategoryForLink(link, tree);
      const target = saved ? { slug: saved.slug, name: link.label } : newSavedCategoryForLink(link);
      if (!target.slug || bySlug.has(target.slug)) return;
      bySlug.set(target.slug, {
        slug: target.slug,
        name: link.label,
        section: section.title,
        inSidebar: true,
        customCategoryId: saved?.id,
      });
    });
  });
  const byName = (a: SidebarParentOption, b: SidebarParentOption) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const shown = Array.from(bySlug.values()).sort(byName);
  const hidden = tree
    .filter((category) => !bySlug.has(category.slug))
    .map((category) => ({ slug: category.slug, name: category.name, inSidebar: false, customCategoryId: category.id }))
    .sort(byName);
  return [...shown, ...hidden];
};

/**
 * Upload choices a sidebar group contributes for its own category: built-in
 * links that open a saved page (/c/...), such as a page filed under another
 * parent but shown in this group.
 */
export const getSidebarPageChoices = (
  category: string,
  links: SidebarGroupLink[]
): Array<{ id: string; name: string }> => {
  const key = matchKey(category);
  if (!key) return [];
  const link = links.find((item) => savedCategoryMatchesLink({ slug: key, name: category }, item));
  if (!link) return [];
  return (link.subItems || [])
    .filter((item) => item.path.startsWith('/c/'))
    .map((item) => ({ id: matchKey(lastPathSegment(item.path)), name: item.label }))
    .filter((choice) => !!choice.id);
};
