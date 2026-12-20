// Run: node --test scripts/generate-daily-story.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {GENRE_CATALOG, pickTheme, resolveTargetSeconds} from './generate-daily-story.mjs';
import {BASE_LOCATION_IDS} from './location-presets.mjs';

const town = GENRE_CATALOG.find((g) => g.id === 'in_this_town');

test('in_this_town has 50 unique themes and valid locations', () => {
  assert.equal(town.themes.length, 50);
  assert.equal(new Set(town.themes).size, 50);
  for (const loc of town.preferredLocations) assert.ok(BASE_LOCATION_IDS.includes(loc), loc);
});

test('in_this_town length: 100-200 kept, anything else becomes random 100-200', () => {
  assert.equal(resolveTargetSeconds('150', town), 150);
  assert.equal(resolveTargetSeconds('100', town), 100);
  assert.equal(resolveTargetSeconds('200', town), 200);
  for (const raw of ['60', '230', 'auto', '', undefined, 'standard_60s', 'abc']) {
    for (let i = 0; i < 50; i++) {
      const s = resolveTargetSeconds(raw, town);
      assert.ok(s >= 100 && s <= 200, `${raw} -> ${s}`);
    }
  }
});

test('other genres keep the old length rules', () => {
  const other = GENRE_CATALOG.find((g) => g.id === 'teen_outsmart');
  assert.equal(resolveTargetSeconds('60', other), 60);
  assert.equal(resolveTargetSeconds('240', other), 240);
  const s = resolveTargetSeconds('auto', other);
  assert.ok(s >= 63 && s <= 150);
});

test('only uploaded videos block a theme', () => {
  const genre = {id: 'g', label: 'G', themes: ['a', 'b'], inventWhenThemesRunOut: true};
  const history = [
    {genre: 'g', theme: 'a', uploaded: true},
    {genre: 'g', theme: 'b', uploaded: false},
    {genre: 'other', theme: 'b', uploaded: true},
  ];
  for (let i = 0; i < 30; i++) assert.equal(pickTheme(genre, history).topic, 'b');
});

test('all themes uploaded: invent if allowed, else reuse', () => {
  const used = [{genre: 'g', theme: 'a', uploaded: true}, {genre: 'g', theme: 'b', uploaded: true}];
  const inventing = pickTheme({id: 'g', label: 'G', themes: ['a', 'b'], inventWhenThemesRunOut: true}, used);
  assert.equal(inventing.fromList, false);
  assert.match(inventing.topic, /brand-new original premise/);
  const reusing = pickTheme({id: 'g', label: 'G', themes: ['a', 'b']}, used);
  assert.equal(reusing.fromList, true);
  assert.ok(['a', 'b'].includes(reusing.topic));
});
