import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizeCategoryAssignment } from './categoryAssignment';
import { getUploadDestinationRoute } from './categoryRoute';
import { filterVideosBySubcategory } from './videoFiltering';
import { buildCategoryChoices, buildSubcategoryChoices, standardVideoCategories } from './videoCategoryOptions';
import { getSidebarParentOptions } from '@/lib/sidebarAttachment';
import { sidebarSections, sidebarGroupLinks } from '@/components/sidebar/sidebarSections';
import type { UploadedVideo } from '@/context/UploadedVideosContext';

const video = (id: string, category: string, subcategory = '', tags: string[] = []) =>
  ({ id, title: id, category, subcategory, tags }) as UploadedVideo;

const SHELVES = ['fragrance', 'nail-care', 'personal-grooming', 'skincare'];

describe('Beauty & Personal Care main category', () => {
  test('is offered once as a main category with exactly its four shelves', () => {
    const categories = buildCategoryChoices(standardVideoCategories, []);
    const matches = categories.filter((choice) => choice.name === 'Beauty & Personal Care');
    assert.equal(matches.length, 1);
    assert.equal(matches[0].id, 'beauty-and-personal-care');
    const subs = buildSubcategoryChoices({ selectedCategory: matches[0].id, categories, tree: [], sidebarLinks: sidebarGroupLinks });
    assert.deepEqual(subs.map((choice) => choice.id).sort(), SHELVES);
  });

  test('uploads keep their assignment and land on the matching page', () => {
    assert.deepEqual(canonicalizeCategoryAssignment('Beauty & Personal Care'), { category: 'beauty-and-personal-care', subcategory: undefined });
    assert.equal(getUploadDestinationRoute('Beauty & Personal Care'), '/beauty-and-personal-care');
    for (const shelf of SHELVES) {
      assert.deepEqual(canonicalizeCategoryAssignment('beauty-and-personal-care', shelf), { category: 'beauty-and-personal-care', subcategory: shelf });
      assert.equal(getUploadDestinationRoute('beauty-and-personal-care', shelf), `/beauty-and-personal-care/${shelf}`);
    }
  });

  test('Cosmetics and Hair stay separate main categories with their own shelves', () => {
    const categories = buildCategoryChoices(standardVideoCategories, []);
    for (const name of ['cosmetics', 'hair']) {
      const subs = buildSubcategoryChoices({ selectedCategory: name, categories, tree: [], sidebarLinks: sidebarGroupLinks });
      assert.ok(subs.length > 0, `${name} keeps its shelves`);
      assert.ok(!subs.some((choice) => SHELVES.includes(choice.id)), `${name} gains no beauty shelf`);
    }
    assert.deepEqual(canonicalizeCategoryAssignment('cosmetics', 'eyelashes'), { category: 'cosmetics', subcategory: 'eyelashes' });
  });

  test('shelves show only explicit assignments, never tags or look-alike categories', () => {
    const videos = [
      video('skin', 'beauty-and-personal-care', 'skincare'),
      video('scent', 'beauty-and-personal-care', 'fragrance'),
      video('general', 'beauty-and-personal-care'),
      video('custom', 'beauty-and-personal-care', 'bath-and-body'),
      video('makeup', 'cosmetics', 'makeup-transformation', ['beauty', 'skincare']),
      video('hair', 'hair', 'hair-styles', ['beauty']),
      video('vlogger', 'people', 'beauty-vlogger'),
      video('kids', 'kids', 'beauty'),
    ];
    assert.deepEqual(
      filterVideosBySubcategory(videos, 'Beauty & Personal Care', 'beauty-and-personal-care').map((v) => v.id),
      ['skin', 'scent', 'general', 'custom']
    );
    assert.deepEqual(filterVideosBySubcategory(videos, 'Skincare', 'beauty-and-personal-care/skincare').map((v) => v.id), ['skin']);
    assert.deepEqual(filterVideosBySubcategory(videos, 'Fragrance', 'beauty-and-personal-care/fragrance').map((v) => v.id), ['scent']);
    assert.deepEqual(filterVideosBySubcategory(videos, 'Cosmetics', 'cosmetics').some((v) => v.id === 'skin'), false);
  });

  test('Create Page can file new watch pages under it', () => {
    const option = getSidebarParentOptions(sidebarSections, []).find((item) => item.name === 'Beauty & Personal Care');
    assert.equal(option?.slug, 'beauty-and-personal-care');
    assert.equal(option?.inSidebar, true);
  });
});
