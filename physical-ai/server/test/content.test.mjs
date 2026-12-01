import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const page = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
test('all six courses, 86 scenes and embedded images are identical to v0.11.22', () => {
  const courses = /const COURSES = (.*);/.exec(page)[1], images = /const IMAGES = (.*);/.exec(page)[1];
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(hash(courses), '2db9f14fbcbea850b7e4856ed1212b763089f62f446b0990c4311c51e3bdde52');
  assert.equal(hash(images), '5cd53f7a8a1fe05bbd63224ce62c403ff72814f80742d569bdfcc5606320432c');
  const data = JSON.parse(courses); assert.equal(data.length, 6); assert.equal(data.reduce((sum, row) => sum + row.slides.length, 0), 86);
});
test('lecture rendering has no external script, font, stylesheet or image dependencies', () => {
  assert.deepEqual([...page.matchAll(/<script\s+src="([^"]+)"/g)].map(row => row[1]), ['live-config.js', 'live-client.js']);
  assert.equal(/<(?:img|script|link)\b[^>]*(?:src|href)=["']https?:/i.test(page), false);
  assert.equal(/@import|@font-face/.test(page), false);
});
