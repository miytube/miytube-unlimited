import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCategoryChoices, buildSubcategoryChoices, findCategoryChoice, standardVideoCategories } from './videoCategoryOptions';
import { getSubcategoryOptionsForCategory } from './subcategoryOptions';
import { SWIM_GROUP } from '@/data/swimLinks';
import { allCategoryMappings } from '@/data/allCategoryMappings';

const tree = [
  {
    id: 'c1', slug: 'sports', name: 'Sports',
    subcategories: [
      { id: 's1', slug: 'women-world-swimming-championships', name: 'Women World Swimming Championships', watch_pages: [] },
      { id: 's2', slug: 'nfl', name: 'NFL', watch_pages: [{ id: 'w1', slug: 'nfl-draft-night', name: 'NFL Draft Night' }] },
    ],
  },
  { id: 'c2', slug: 'how-to-style', name: 'How To', subcategories: [{ id: 's3', slug: 'home-building', name: 'Home Building', watch_pages: [] }] },
];
const uploadBase = [{ id: 'sports', name: 'Sports', subcategories: [{ id: 'basketball', name: 'Basketball' }] }];
const ids = (choices: Array<{ id: string }>) => choices.map((choice) => choice.id);

// Upload passes its page's categories; Edit Video passes none. Everything
// else comes from the same builder.
const choicesFor = (formCategories: typeof uploadBase, selectedCategory: string) => {
  const categories = buildCategoryChoices([...formCategories, ...uploadBase], tree);
  return { categories, subcategories: buildSubcategoryChoices({ selectedCategory, categories, tree, sidebarLinks: [SWIM_GROUP] }) };
};

describe('Upload and Edit Video share category choices', () => {
  test('a saved page offered in Upload is offered in Edit Video', () => {
    for (const selected of ['sports', 'Sports', 'swim', 'Swim', 'how-to-style', 'How To', 'nfl']) {
      const upload = choicesFor(uploadBase, selected);
      const edit = choicesFor([], selected);
      assert.deepEqual(ids(edit.categories), ids(upload.categories), selected);
      assert.deepEqual(ids(edit.subcategories), ids(upload.subcategories), selected);
      assert.ok(edit.subcategories.length > 0, selected);
    }
  });

  test('Swim offers the Women World Swimming Championships page with its full slug', () => {
    const swim = choicesFor([], 'swim').subcategories;
    assert.ok(swim.some((choice) => choice.id === 'women-world-swimming-championships'));
    assert.ok(swim.some((choice) => choice.name === 'Diving'));
    assert.ok(ids(choicesFor([], 'sports').subcategories).includes('women-world-swimming-championships'));
  });

  test('a saved subcategory picked as the category offers its watch pages', () => {
    assert.ok(ids(choicesFor([], 'nfl').subcategories).includes('nfl-draft-night'));
  });

  test('a saved value resolves to its choice by slug or by name', () => {
    const { categories } = choicesFor([], 'sports');
    assert.equal(findCategoryChoice(categories, 'Sports')?.id, 'sports');
    assert.equal(findCategoryChoice(categories, 'how-to-and-style')?.id, 'how-to-style');
    assert.equal(ids(categories).filter((id) => id === 'how-to-style').length, 1);
  });
});

describe('Courts uploads', () => {
  test('choosing Courts files the video under the Courts page, not Crime', () => {
    const builtIn = Object.entries(allCategoryMappings)
      .filter(([, info]) => !info.parent)
      .map(([id, info]) => ({ id, name: info.title }));
    const courtsTree = [
      { id: 'c9', slug: 'courts', name: 'Courts', subcategories: [{ id: 's9', slug: 'supreme-court-justices', name: 'Supreme Court Justices', watch_pages: [] }] },
    ];
    const categories = buildCategoryChoices(builtIn, courtsTree);
    assert.equal(findCategoryChoice(categories, 'Courts')?.id, 'courts');
    assert.deepEqual(
      ids(buildSubcategoryChoices({ selectedCategory: 'courts', categories, tree: courtsTree })).includes('supreme-court-justices'),
      true
    );
  });
});

describe('Category and subcategory lists stay separate', () => {
  test('individual watch pages are not offered as main categories', () => {
    const categories = buildCategoryChoices(standardVideoCategories, []);
    const categoryIds = ids(categories);
    for (const page of ['container-ships', 'amphibians', 'courts-police-crime', 'sports-fishing']) {
      assert.equal(categoryIds.includes(page), false, page);
    }
    assert.ok(categories.length < 200, `${categories.length} categories`);
  });

  test('a category only gets the pages filed under it, not those of a parent its name contains', () => {
    const sports = getSubcategoryOptionsForCategory('sports').length;
    assert.ok(sports > 0);
    for (const name of ['sports-fishing', 'High School Sports', 'something-brand-new']) {
      assert.ok(getSubcategoryOptionsForCategory(name).length < 20, name);
    }
  });
});
