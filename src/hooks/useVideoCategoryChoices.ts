import { useMemo } from 'react';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { allCategoryMappings } from '@/data/allCategoryMappings';
import { contentTypes } from '@/data/contentTypes';
import { sidebarGroupLinks } from '@/components/sidebar/sidebarSections';
import {
  buildCategoryChoices,
  buildSubcategoryChoices,
  type CategoryChoice,
  type CategoryChoiceGroup,
} from '@/utils/videoCategoryOptions';

// Categories every video form offers: the standard upload list plus each
// built-in page family with its child pages.
const standardCategories: CategoryChoiceGroup[] = [
  ...(contentTypes.video?.categories || []).map((category) => ({
    id: category.id,
    name: category.name,
    subcategories: category.subcategories || [],
  })),
  ...Object.entries(allCategoryMappings)
    .filter(([, info]) => !info.parent)
    .map(([key, info]) => ({
      id: key,
      name: info.title,
      subcategories: Object.entries(allCategoryMappings)
        .filter(([, child]) => child.parent?.route === `/${key}`)
        .map(([childKey, child]) => ({ id: childKey, name: child.title })),
    })),
];

/**
 * The category and subcategory lists for Upload and Edit Video. Each form
 * passes only what is its own: page-specific categories and the names the
 * person has just typed.
 */
export const useVideoCategoryChoices = ({
  selectedCategory,
  formCategories,
  typedCategories,
  typedSubcategories,
}: {
  selectedCategory?: string;
  formCategories?: CategoryChoiceGroup[];
  typedCategories?: CategoryChoiceGroup[];
  typedSubcategories?: CategoryChoice[];
}) => {
  const { tree } = useCustomCategories();

  const categories = useMemo(
    () => buildCategoryChoices([...(formCategories || []), ...standardCategories], tree, typedCategories),
    [formCategories, tree, typedCategories]
  );

  const subcategories = useMemo(
    () =>
      buildSubcategoryChoices({
        selectedCategory,
        categories,
        tree,
        sidebarLinks: sidebarGroupLinks,
        typed: typedSubcategories,
      }),
    [selectedCategory, categories, tree, typedSubcategories]
  );

  return { categories, subcategories };
};
