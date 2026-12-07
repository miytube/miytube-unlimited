import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  attachSavedPages,
  findLinkForSavedCategory,
  getSidebarPageChoices,
  getSidebarParentOptions,
  newSavedCategoryForLink,
  savedCategoryMatchesLink,
} from './sidebarAttachment';
import { SWIM_GROUP, SWIM_LINKS } from '@/data/swimLinks';

const page = (slug: string, name: string) => ({ id: `id-${slug}`, slug, name, watch_pages: [] });
const swimSaved = { id: 'cat-swim', slug: 'swim', name: 'Swim', subcategories: [page('open-water', 'Open Water')] };
const sportsSaved = { id: 'cat-sports', slug: 'sports', name: 'Sports', subcategories: [page('fiba-women-s-games', "FIBA Women's Games")] };
const nba = { id: 'sports-nba', label: 'NBA Basketball', path: '/sports/nba' };
const sections = [{ title: 'SPORTS', links: [nba, SWIM_GROUP] }];

describe('Swim sidebar group and Swimming page', () => {
  test('both read one list, so every Swim link is on the Swimming page', () => {
    assert.deepEqual(SWIM_GROUP.subItems.map((item) => item.path), SWIM_LINKS.map((item) => item.path));
    assert.ok(SWIM_LINKS.every((item) => item.description));
    assert.ok(SWIM_GROUP.subItems.some((item) => item.path === '/c/sports/women-world-swimming-championships'));
  });

  test('a page saved under Swim joins the same list for both', () => {
    const paths = (attachSavedPages(SWIM_GROUP, [sportsSaved, swimSaved]).subItems || []).map((item) => item.path);
    assert.ok(paths.includes('/c/swim/open-water'));
    assert.ok(!paths.includes('/c/sports/fiba-women-s-games'));
    assert.equal(paths.length, SWIM_LINKS.length + 1);
  });
});

describe('Create Page offers the groups the sidebar renders', () => {
  test('a sidebar group is offered and a new page filed under it attaches to that group', () => {
    const options = getSidebarParentOptions(sections, [sportsSaved]);
    const swim = options.find((option) => option.name === 'Swim');
    assert.deepEqual(swim, { slug: 'swim', name: 'Swim', section: 'SPORTS', inSidebar: true, customCategoryId: undefined });
    const created = { id: 'new', slug: swim!.slug, name: swim!.name, subcategories: [page('relays', 'Relays')] };
    assert.ok((attachSavedPages(SWIM_GROUP, [created]).subItems || []).some((item) => item.path === '/c/swim/relays'));
  });

  test('a group reached by a mapped route files pages under the slug that route maps to', () => {
    assert.deepEqual(newSavedCategoryForLink(nba), { slug: 'nba-basketball', name: 'NBA Basketball' });
    assert.ok(savedCategoryMatchesLink({ slug: 'nba-basketball', name: 'anything' }, nba));
  });

  test('a saved category no group shows is marked search-only and listed last', () => {
    const options = getSidebarParentOptions(sections, [sportsSaved, swimSaved]);
    assert.deepEqual(options.map((option) => [option.name, option.inSidebar]), [
      ['NBA Basketball', true],
      ['Swim', true],
      ['Sports', false],
    ]);
    assert.equal(options[1].customCategoryId, 'cat-swim');
    assert.equal(findLinkForSavedCategory(sportsSaved, sections[0].links, [sportsSaved, swimSaved]), undefined);
    assert.equal(findLinkForSavedCategory(swimSaved, sections[0].links, [sportsSaved, swimSaved])?.label, 'Swim');
  });

  test('the shared list names exactly the sections the sidebar renders', () => {
    const sidebar = readFileSync('src/components/Sidebar.tsx', 'utf8');
    const rendered = [...sidebar.slice(sidebar.indexOf('!effectiveCollapsed && isMiyTube')).matchAll(/<(\w+Links) \/>/g)].map((m) => m[1]);
    const registry = readFileSync('src/components/sidebar/sidebarSections.ts', 'utf8');
    const listed = [...registry.matchAll(/component: '(\w+)'/g)].map((m) => m[1]);
    assert.ok(rendered.length > 20);
    assert.deepEqual(listed, rendered);
  });
});

describe('pages a group shows from another parent', () => {
  test('Swim offers the Women World Swimming Championships page by its real slug', () => {
    assert.deepEqual(getSidebarPageChoices('Swim', [nba, SWIM_GROUP]), [
      { id: 'women-world-swimming-championships', name: 'Women World Swimming Championships' },
    ]);
    assert.deepEqual(getSidebarPageChoices('swim', [nba, SWIM_GROUP]).map((c) => c.id), ['women-world-swimming-championships']);
    assert.deepEqual(getSidebarPageChoices('NBA Basketball', [nba, SWIM_GROUP]), []);
  });
});
