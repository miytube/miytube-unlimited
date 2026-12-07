import { useMemo } from 'react';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { sidebarGroupLinks } from '@/components/sidebar/sidebarSections';
import {
  buildCategoryChoices,
  buildSubcategoryChoices,
  standardVideoCategories,
  type CategoryChoice,
  type CategoryChoiceGroup,
} from '@/utils/videoCategoryOptions';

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
    () => buildCategoryChoices([...(formCategories || []), ...standardVideoCategories], tree, typedCategories),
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
