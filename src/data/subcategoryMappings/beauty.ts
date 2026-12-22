import { Droplets, Flower2, Scissors, Hand } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { SubcategoryMapping } from './types';
import {
  BEAUTY_BASE_PATH,
  BEAUTY_CATEGORY_NAME,
  BEAUTY_SHELVES,
  beautyShelfPath,
} from '@/data/beautyPersonalCare';

const icons: Record<string, LucideIcon> = {
  skincare: Droplets,
  fragrance: Flower2,
  'personal-grooming': Scissors,
  'nail-care': Hand,
};

export const beautySubcategories: SubcategoryMapping = Object.fromEntries(
  BEAUTY_SHELVES.map((shelf) => [
    beautyShelfPath(shelf.slug),
    {
      title: shelf.label,
      description: shelf.description,
      icon: icons[shelf.slug] || Flower2,
      parent: { route: BEAUTY_BASE_PATH, name: BEAUTY_CATEGORY_NAME },
    },
  ])
);
