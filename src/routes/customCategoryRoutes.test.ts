import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoutesFromElements, matchRoutes } from 'react-router-dom';
import { customCategoryRoutes } from './customCategoryRoutes';

test('deleted Regular Season College Football Championship Game redirects to Conferences Championship', () => {
  const routes = createRoutesFromElements(customCategoryRoutes);
  for (const path of [
    '/sports/college/regular-season-college-football-championship-game',
    '/c/college-sports/regular-season-college-football-championship-game',
  ]) {
    const matches = matchRoutes(routes, path);
    const redirect = matches?.at(-1)?.route.element;
    assert.ok(redirect && typeof redirect === 'object' && 'props' in redirect);
    assert.equal(redirect.props.to, '/sports/college/college-football-regular-season-conferences-championship-gam');
    assert.equal(redirect.props.replace, true);
  }
});