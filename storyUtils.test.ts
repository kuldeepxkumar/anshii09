import test from 'node:test';
import assert from 'node:assert/strict';
import { clampPage, splitLetterPages } from './storyUtils';

test('splitLetterPages returns single empty string for empty input', () => {
  assert.deepEqual(splitLetterPages(''), ['']);
});

test('splitLetterPages splits text by word count threshold', () => {
  const words = Array.from({ length: 190 }, (_, i) => `word${i}`).join(' ');
  const pages = splitLetterPages(words, 180);
  assert.equal(pages.length, 2);
});

test('clampPage bounds index within valid page range', () => {
  assert.equal(clampPage(-5, 10), 0);
  assert.equal(clampPage(25, 10), 9);
  assert.equal(clampPage(3, 10), 3);
  assert.equal(clampPage(NaN, 0), 0);
});
