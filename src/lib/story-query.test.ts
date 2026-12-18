import test from 'node:test';
import assert from 'node:assert/strict';
import { parseStoryQuery } from './story-query';

test('defaults to a 20 story page and trims search terms', () => {
  const parsed = parseStoryQuery(new URLSearchParams('q=%20Yakshagana%20'));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.value, { q: 'Yakshagana', category: undefined, region: undefined, topic: undefined, cursor: undefined, limit: 20 });
});

test('accepts supported filters and page size', () => {
  const parsed = parseStoryQuery(new URLSearchParams('category=folk-music&region=assam&topic=yakshagana&cursor=abc&limit=50'));
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.value, { q: '', category: 'folk-music', region: 'assam', topic: 'yakshagana', cursor: 'abc', limit: 50 });
});

test('rejects invalid limits and overly long search terms', () => {
  for (const query of ['limit=0', 'limit=51', 'limit=1.5', 'limit=abc', `q=${'x'.repeat(101)}`]) {
    assert.equal(parseStoryQuery(new URLSearchParams(query)).ok, false, query);
  }
});
