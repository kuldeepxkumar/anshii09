import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MEMORIES } from './libraryData.js';
import { buildIntelligentPages } from './libraryLayout.js';
import { LEVELS, allMomentsComplete, momentPhotoForLevel } from './momentsLogic.js';

test('buildIntelligentPages creates balanced pages covering all 99 default memories', () => {
  const pages = buildIntelligentPages(DEFAULT_MEMORIES);
  assert.ok(pages.length > 30);
  const totalItems = pages.reduce((sum: number, p: { items: unknown[] }) => sum + p.items.length, 0);
  assert.equal(totalItems, DEFAULT_MEMORIES.length);
  assert.equal(pages[0].layout, 'hero');
  assert.equal(pages[0].pageNum, 1);
  assert.equal(pages[pages.length - 1].pageNum, pages.length);
});

test('momentPhotoForLevel unlocks only when stars > 0', () => {
  const progress = { unlocked: 2, stars: [3, 0] };
  assert.equal(momentPhotoForLevel(progress, 0), './assets/photos/moments/moment-01.webp');
  assert.equal(momentPhotoForLevel(progress, 1), '');
});

test('allMomentsComplete checks all 10 levels have stars', () => {
  assert.equal(allMomentsComplete({ stars: [3, 2, 1] }), false);
  assert.equal(
    allMomentsComplete({ stars: LEVELS.map(() => 1) }),
    true,
  );
});
