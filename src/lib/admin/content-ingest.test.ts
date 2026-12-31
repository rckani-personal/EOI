import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, slugify, stripHtml } from './content-ingest';

test('parseFeed reads RSS items and strips HTML', () => {
  const xml = `<?xml version="1.0"?><rss><channel>
    <item><title>Odissi &amp; heritage</title><link>https://example.org/story-1</link>
      <description><![CDATA[<p>A short summary about <b>Odissi</b>.</p>]]></description>
      <pubDate>Mon, 01 Dec 2026 10:00:00 GMT</pubDate><guid>s1</guid></item>
    <item><title>Broken item without link</title></item>
  </channel></rss>`;
  const items = parseFeed(xml);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Odissi & heritage');
  assert.equal(items[0].link, 'https://example.org/story-1');
  assert.equal(items[0].summary, 'A short summary about Odissi .');
  assert.equal(items[0].externalId, 's1');
  assert.ok(items[0].publishedAt instanceof Date);
});

test('parseFeed reads Atom entries', () => {
  const xml = `<feed><entry><title>Kathak in Delhi</title>
    <link rel="alternate" href="https://example.org/kathak" />
    <summary>Classical dance evening.</summary><published>2026-12-02T10:00:00Z</published><id>tag:1</id></entry></feed>`;
  const items = parseFeed(xml);
  assert.equal(items.length, 1);
  assert.equal(items[0].link, 'https://example.org/kathak');
  assert.equal(items[0].externalId, 'tag:1');
});

test('slugify and stripHtml normalize text', () => {
  assert.equal(slugify('Bharatanatyam: Temple & Stage!'), 'bharatanatyam-temple-stage');
  assert.equal(slugify('!!!'), 'story');
  assert.equal(stripHtml('<p>Hello&nbsp;<em>world</em></p>'), 'Hello world');
});
