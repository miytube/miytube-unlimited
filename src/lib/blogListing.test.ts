import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { BLOG_PAGE_SIZE, blogSearchFilter, fetchBlogPage, parseBlogPage } from './blogListing';

function mockClient(result: object = { data: [], count: 0, error: null }) {
  const calls: [string, ...unknown[]][] = [];
  const chain: any = {};
  for (const method of ['from', 'select', 'eq', 'or', 'order', 'range']) {
    chain[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return method === 'range' ? Promise.resolve(result) : chain;
    };
  }
  return { client: chain, calls };
}

describe('Blog discovery', () => {
  test('searches all published site articles before applying the page range', async () => {
    const post = { title: 'Kobe Bryant the Pied Piper of Laker Nation' };
    const { client, calls } = mockClient({ data: [post], count: 1, error: null });
    assert.deepEqual(await fetchBlogPage(client, 'miytube', 'Kobe', 1), { posts: [post], total: 1 });
    assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'is_published' && call[2] === true));
    assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'site' && call[2] === 'miytube'));
    assert.deepEqual(calls.find(call => call[0] === 'or'), ['or', 'title.ilike."%Kobe%",excerpt.ilike."%Kobe%",content.ilike."%Kobe%"']);
    assert.ok(calls.findIndex(call => call[0] === 'or') < calls.findIndex(call => call[0] === 'range'));
  });

  test('browses beyond the former 50-post cutoff with exact totals and stable newest-first order', async () => {
    const { client, calls } = mockClient({ data: [], count: 251, error: null });
    assert.equal((await fetchBlogPage(client, 'miytube', '', 6)).total, 251);
    assert.deepEqual(calls.find(call => call[0] === 'range'), ['range', 60, 71]);
    assert.deepEqual(calls.filter(call => call[0] === 'order'), [['order', 'created_at', { ascending: false }], ['order', 'id', { ascending: false }]]);
    assert.deepEqual(calls.find(call => call[0] === 'select')?.[2], { count: 'exact' });
    assert.equal(calls.some(call => call[0] === 'or'), false);
    assert.equal(BLOG_PAGE_SIZE, 12);
  });

  test('treats punctuation and wildcards as literal search text', () => {
    assert.equal(blogSearchFilter('  50%_"(a,b)  '), 'title.ilike."%50\\%\\_\\"(a,b)%",excerpt.ilike."%50\\%\\_\\"(a,b)%",content.ilike."%50\\%\\_\\"(a,b)%"');
  });

  test('defaults invalid page addresses to the first page', () => {
    for (const value of [null, '', 'nope', '-1', '0', '1.5', 'Infinity', '9007199254740992']) assert.equal(parseBlogPage(value), 1);
    assert.equal(parseBlogPage('21'), 21);
  });

  test('does not disguise failed reads as empty results', async () => {
    const { client } = mockClient({ data: null, count: null, error: new Error('Read failed') });
    await assert.rejects(fetchBlogPage(client, 'miytube', '', 1), /Read failed/);
  });

  test('recovers the total for an out-of-range page so navigation can clamp it', async () => {
    const { client } = mockClient();
    client.range = (start: number) => Promise.resolve(start > 0
      ? { data: null, count: null, error: { code: 'PGRST103' } }
      : { data: [], count: 251, error: null });
    assert.deepEqual(await fetchBlogPage(client, 'miytube', '', 99999), { posts: [], total: 251 });
  });
});