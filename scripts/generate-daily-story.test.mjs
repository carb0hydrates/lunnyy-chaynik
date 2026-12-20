// Run: node --test scripts/generate-daily-story.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GENRE_CATALOG,
  buildFilesFromGenerated,
  generateWithLengthRetry,
  pickTheme,
  resolveTargetSeconds,
} from './generate-daily-story.mjs';
import {BASE_LOCATION_IDS} from './location-presets.mjs';

const town = GENRE_CATALOG.find((g) => g.id === 'in_this_town');

test('in_this_town has 50 unique themes and valid locations', () => {
  assert.equal(town.themes.length, 50);
  assert.equal(new Set(town.themes).size, 50);
  for (const loc of town.preferredLocations) assert.ok(BASE_LOCATION_IDS.includes(loc), loc);
});

test('in_this_town length: 70-120 kept, anything else becomes random 70-120', () => {
  assert.equal(resolveTargetSeconds('95', town), 95);
  assert.equal(resolveTargetSeconds('70', town), 70);
  assert.equal(resolveTargetSeconds('120', town), 120);
  for (const raw of ['60', '150', '230', 'auto', '', undefined, 'standard_60s', 'abc']) {
    for (let i = 0; i < 50; i++) {
      const s = resolveTargetSeconds(raw, town);
      assert.ok(s >= 70 && s <= 120, `${raw} -> ${s}`);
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

test('in_this_town storyboard adds subShots, walk paths, faceEnd, anti-repeat cameras (no VFX/filters)', () => {
  const sampleGen = {
    title: 'Weather Vane Rule',
    description: 'Test #shorts',
    characters: [
      {id: 'mc', name: 'Kael', outfit: 'Street_Hoodie_Green', hair: 'Black_Messy_Anime'},
      {id: 'rival', name: 'Vex', outfit: 'Mayor_Tuxedo', hair: 'Bacon_Brown'},
      {id: 'ally', name: 'Nora', outfit: 'School_Blazer_Girl', hair: 'Blonde_Bob'},
    ],
    beats: [
      {
        scene: 'hook',
        speaker: 'narrator',
        text: 'In our town, the weather vane points at whoever is planning something bad.',
        sfx: 'boom',
        location: 'RobloxTown_Day',
        mood: 'day',
        cameraPreset: 'establishingWide',
        cutToCamera: 'closeUpCenter',
        mcSlot: 'center', mcPose: 'walk', mcMove: 'approachCenter', mcFace: 'neutral', mcFaceEnd: 'shocked',
        rivalSlot: 'right', rivalPose: 'crossedArms', rivalFace: 'smug',
        allySlot: 'left', allyPose: 'idle', allyFace: 'ohMy',
      },
      {
        scene: 'climax',
        speaker: 'rival',
        text: 'You cannot prove anything because I am the class president.',
        sfx: 'alarm',
        location: 'SchoolExterior_Sunset',
        mood: 'alert',
        cameraPreset: 'establishingWide', // same as beat 1 -> anti-repeat must rotate
        mcSlot: 'left', mcPose: 'point', mcFace: 'angry',
        rivalSlot: 'center', rivalPose: 'angry', rivalFace: 'angry',
        allySlot: 'right', allyPose: 'scared', allyFace: 'scared',
      },
    ],
  };

  const out = buildFilesFromGenerated(sampleGen, town, 'RobloxTown_Day', {});
  assert.equal(out.storyboard.storyPalette, undefined);
  assert.equal(out.storyboard.beats.length, 2);

  const b1 = out.storyboard.beats[0];
  assert.equal(b1.subShots.length, 2);
  assert.equal(b1.subShots[0].atProgress, 0);
  assert.equal(b1.subShots[1].atProgress, 0.54);
  assert.equal(b1.lighting, undefined);
  assert.equal(b1.insertCard, undefined);
  assert.ok(Array.isArray(b1.actors.mc.moveFrom) && Array.isArray(b1.actors.mc.moveTo));
  assert.equal(b1.actors.mc.faceEnd, 'shocked');

  const b2 = out.storyboard.beats[1];
  assert.notDeepEqual(b2.camera, b1.camera, 'anti-repeat must rotate away from repeated establishingWide');
});

test('non-in_this_town genres stay untouched (no subShots, lighting, insertCard, moveFrom, faceEnd)', () => {
  const other = GENRE_CATALOG.find((g) => g.id === 'teen_outsmart');
  const sampleGen = {
    title: 'Locker Trick',
    beats: [
      {
        scene: 'hook',
        speaker: 'mc',
        text: 'He locked my locker, not knowing I had the master key.',
        location: 'SchoolHallway_Day',
        cameraPreset: 'centerMedium',
        mcSlot: 'center', mcPose: 'walk', mcMove: 'approachCenter', mcFace: 'smug', mcFaceEnd: 'laugh',
        rivalSlot: 'right', rivalPose: 'angry', rivalFace: 'angry',
        allySlot: 'left', allyPose: 'idle', allyFace: 'neutral',
        insertCard: {type: 'note', title: 'NOTE', body: 'Should be ignored'},
      },
    ],
  };
  const out = buildFilesFromGenerated(sampleGen, other, 'SchoolHallway_Day', {});
  assert.equal(out.storyboard.storyPalette, undefined);
  const b1 = out.storyboard.beats[0];
  assert.equal(b1.subShots, undefined);
  assert.equal(b1.lighting, undefined);
  assert.equal(b1.insertCard, undefined);
  assert.equal(b1.actors.mc.moveFrom, undefined);
  assert.equal(b1.actors.mc.faceEnd, undefined);
});

test('generateWithLengthRetry accepts any script in [70s, 120s], retries too-short/too-long, and keeps closest', async () => {
  // Accepts anything inside [320, 550] immediately on attempt 1
  let immediateCalls = 0;
  const resOk = await generateWithLengthRetry({
    models: ['lite'],
    basePrompt: 'PROMPT',
    minWordsTarget: 320,
    maxWordsTarget: 550,
    onLog: () => {},
    callModel: async () => {
      immediateCalls++;
      return JSON.stringify({words: 360});
    },
    parseAndBuild: (raw) => ({historyEntry: {wordCount: JSON.parse(raw).words}}),
  });
  assert.equal(resOk.historyEntry.wordCount, 360);
  assert.equal(immediateCalls, 1);

  // Too short -> retries once -> falls back to next model; too long -> retries with tighten correction
  const calls = [];
  const res1 = await generateWithLengthRetry({
    models: ['lite', 'strong'],
    basePrompt: 'PROMPT',
    minWordsTarget: 320,
    maxWordsTarget: 550,
    onLog: () => {},
    callModel: async (model, prompt) => {
      calls.push({
        model,
        tooShortNote: prompt.includes('under 70 seconds'),
        tooLongNote: prompt.includes('over 2 minutes'),
      });
      if (model === 'lite' && calls.length === 1) return JSON.stringify({words: 240});
      if (model === 'lite' && calls.length === 2) return JSON.stringify({words: 620});
      return JSON.stringify({words: 410});
    },
    parseAndBuild: (raw) => ({historyEntry: {wordCount: JSON.parse(raw).words}}),
  });
  assert.equal(res1.historyEntry.wordCount, 410);
  assert.deepEqual(calls, [
    {model: 'lite', tooShortNote: false, tooLongNote: false},
    {model: 'lite', tooShortNote: true, tooLongNote: false},
    {model: 'strong', tooShortNote: false, tooLongNote: false},
  ]);

  // Exhausted models: returns closest to [320, 550] instead of failing
  const res2 = await generateWithLengthRetry({
    models: ['m1', 'm2'],
    basePrompt: 'PROMPT',
    minWordsTarget: 320,
    maxWordsTarget: 550,
    onLog: () => {},
    callModel: async (model) => JSON.stringify({words: model === 'm1' ? 290 : 650}),
    parseAndBuild: (raw) => ({historyEntry: {wordCount: JSON.parse(raw).words}}),
  });
  assert.equal(res2.historyEntry.wordCount, 290);
});
