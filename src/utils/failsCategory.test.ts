import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalizeCategoryAssignment, getKnownParentCategoryOptions } from './categoryAssignment';
import { getSubcategoryOptionsForCategory } from './subcategoryOptions';
import { getUploadDestinationRoute } from './categoryRoute';
import { filterVideosBySubcategory } from './videoFiltering';
import type { UploadedVideo } from '@/context/UploadedVideosContext';

const video = (id: string, category: string, subcategory = '', tags: string[] = []) =>
  ({ id, title: id, category, subcategory, tags }) as UploadedVideo;

describe('Fails independent main category', () => {
  test('Fails stays a main category with and without its general upload choice', () => {
    assert.ok(getKnownParentCategoryOptions().some((option) => option.id === 'fails'));
    assert.deepEqual(canonicalizeCategoryAssignment('Fails'), { category: 'fails', subcategory: undefined });
    assert.deepEqual(canonicalizeCategoryAssignment('Fails', 'fails'), { category: 'fails', subcategory: 'fails' });
    assert.equal(getUploadDestinationRoute('Fails'), '/fails');
    assert.equal(getUploadDestinationRoute('Fails', 'fails'), '/fails');
  });

  test('all three upload choices lead to their existing Fails pages', () => {
    assert.deepEqual(getSubcategoryOptionsForCategory('fails').map((choice) => choice.id).sort(), ['expensive', 'fails', 'people']);
    assert.equal(getUploadDestinationRoute('Fails', 'expensive'), '/fails/expensive');
    assert.equal(getUploadDestinationRoute('Fails', 'people'), '/fails/people');
    assert.ok(!getSubcategoryOptionsForCategory('comedy').some((choice) => ['Fails', 'Fails / Epic Fails', 'Expensive Fails & Crashes', 'People Fails & Comedy'].includes(choice.name)));
  });

  test('the main shelf preserves assigned and legacy fails without pulling in tags or Bloopers', () => {
    const videos = [
      video('general', 'fails', 'fails'), video('costly', 'fails', 'expensive'),
      video('people', 'fails', 'people'), video('legacy', 'comedy', 'fails'),
      video('old-costly', 'fails-expensive'), video('bloopers', 'bloopers', 'fails'),
      video('sports', 'sports', 'football', ['fails']), video('comedy', 'comedy', 'standup', ['fails']),
    ];
    assert.deepEqual(filterVideosBySubcategory(videos, 'Fails', 'fails').map((v) => v.id), ['general', 'costly', 'people', 'legacy', 'old-costly']);
  });

  test('each specific shelf only shows its assigned child', () => {
    const videos = [video('general', 'fails', 'fails'), video('costly', 'fails', 'expensive'), video('people', 'fails', 'people'), video('bloopers', 'bloopers', 'expensive')];
    assert.deepEqual(filterVideosBySubcategory(videos, 'Expensive Fails & Crashes', 'fails/expensive').map((v) => v.id), ['costly']);
    assert.deepEqual(filterVideosBySubcategory(videos, 'People Fails & Comedy', 'fails/people').map((v) => v.id), ['people']);
  });
});