import { getSubcategoryOptionsForCategory } from '@/utils/subcategoryOptions';
import { getKnownParentCategoryOptions } from '@/utils/categoryAssignment';
import { canonicalHowToCategory } from '@/utils/howToCategory';
import { contentTypes } from '@/data/contentTypes';
import { getSidebarPageChoices, type SavedCategory, type SidebarGroupLink } from '@/lib/sidebarAttachment';

// Category and subcategory choices for a video. Upload and Edit Video both
// build their lists here, so a page offered in one is offered in the other.

export interface CategoryChoice {
  id: string;
  name: string;
}

export interface CategoryChoiceGroup extends CategoryChoice {
  subcategories?: CategoryChoice[];
}

// The main categories every video form starts from. Only real parents belong
// here: individual watch pages are subcategories, never categories.
export const standardVideoCategories: CategoryChoiceGroup[] = (contentTypes.video?.categories || []).map(
  (category) => ({ id: category.id, name: category.name, subcategories: category.subcategories || [] })
);

// "MMA & Fighting", "mma-and-fighting" and "mma & fighting" are one bucket.
export const categoryChoiceKey = (value?: string) =>
  (value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const isHowTo = (choice: CategoryChoice) =>
  canonicalHowToCategory(choice.id) === 'how-to-style' || canonicalHowToCategory(choice.name) === 'how-to-style';

const savedCategoryGroups = (tree: SavedCategory[]): CategoryChoiceGroup[] =>
  tree.map((category) => ({
    id: category.slug,
    name: category.name,
    subcategories: category.subcategories.flatMap((sub) => [
      { id: sub.slug, name: sub.name },
      ...sub.watch_pages.map((watch) => ({ id: watch.slug, name: watch.name })),
    ]),
  }));

/** Built-in, known, saved and just-typed categories merged into one list. */
export const buildCategoryChoices = (
  base: CategoryChoiceGroup[],
  tree: SavedCategory[],
  typed: CategoryChoiceGroup[] = []
): CategoryChoiceGroup[] => {
  const known = getKnownParentCategoryOptions().map((choice) => ({ ...choice, subcategories: [] }));
  const merged = new Map<string, CategoryChoiceGroup>();
  [...base, ...known, ...savedCategoryGroups(tree), ...typed].forEach((choice) => {
    const howTo = isHowTo(choice);
    const key = howTo ? 'how-to-style' : categoryChoiceKey(choice.name) || categoryChoiceKey(choice.id);
    if (!key) return;
    const existing = merged.get(key);
    merged.set(key, {
      id: howTo ? 'how-to-style' : existing?.id || choice.id,
      name: howTo ? 'How To' : existing?.name || choice.name,
      subcategories: [...(existing?.subcategories || []), ...(choice.subcategories || [])],
    });
  });
  return Array.from(merged.values());
};

/** The chosen category, matched by id or by name so slugs and typed names both resolve. */
export const findCategoryChoice = (
  choices: CategoryChoiceGroup[],
  selected?: string
): CategoryChoiceGroup | undefined => {
  if (!selected) return undefined;
  const key = categoryChoiceKey(canonicalHowToCategory(selected));
  return (
    choices.find((choice) => choice.id === selected) ||
    choices.find((choice) => categoryChoiceKey(choice.id) === key || categoryChoiceKey(choice.name) === key)
  );
};

export const buildSubcategoryChoices = ({
  selectedCategory,
  categories,
  tree,
  sidebarLinks = [],
  typed = [],
}: {
  selectedCategory?: string;
  categories: CategoryChoiceGroup[];
  tree: SavedCategory[];
  sidebarLinks?: SidebarGroupLink[];
  typed?: CategoryChoice[];
}): CategoryChoice[] => {
  if (!selectedCategory) return [];
  const selected = findCategoryChoice(categories, selectedCategory);
  const keys = new Set(
    [selectedCategory, selected?.id, selected?.name].filter(Boolean).map((value) => categoryChoiceKey(value))
  );

  const merged = new Map<string, CategoryChoice>();
  const ids = new Set<string>();
  const add = (choice: CategoryChoice) => {
    const key = categoryChoiceKey(choice.name) || categoryChoiceKey(choice.id);
    if (!key || merged.has(key) || ids.has(choice.id)) return;
    merged.set(key, choice);
    ids.add(choice.id);
  };

  (selected?.subcategories || []).forEach(add);

  // Saved pages under ANY saved category matching the selection by slug or
  // name, so parents that share a slug or a name are never dropped.
  tree.forEach((category) => {
    if (!keys.has(categoryChoiceKey(category.slug)) && !keys.has(categoryChoiceKey(category.name))) return;
    category.subcategories.forEach((sub) => {
      add({ id: sub.slug, name: sub.name });
      sub.watch_pages.forEach((watch) => add({ id: watch.slug, name: watch.name }));
    });
  });

  getSubcategoryOptionsForCategory(selectedCategory).forEach(add);
  if (selected) getSubcategoryOptionsForCategory(selected.id).forEach(add);

  // The selection is itself a saved subcategory (e.g. "NFL" under Sports):
  // offer its watch pages.
  tree.forEach((category) => {
    category.subcategories.forEach((sub) => {
      if (!keys.has(categoryChoiceKey(sub.slug)) && !keys.has(categoryChoiceKey(sub.name))) return;
      sub.watch_pages.forEach((watch) => add({ id: watch.slug, name: watch.name }));
    });
  });

  // Saved pages the sidebar shows inside this group although they are filed
  // under another parent.
  [selectedCategory, selected?.id, selected?.name].forEach((value) => {
    if (value) getSidebarPageChoices(value, sidebarLinks).forEach(add);
  });

  typed.forEach(add);

  return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name));
};
