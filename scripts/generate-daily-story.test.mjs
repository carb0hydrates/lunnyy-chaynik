// Run: node --test scripts/generate-daily-story.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GENRE_CATALOG,
  VALID_HELD_PROPS,
  buildFilesFromGenerated,
  generateWithLengthRetry,
  inferAudioDirecting,
  pickTheme,
  resolveTargetSeconds,
} from './generate-daily-story.mjs';
import {BASE_LOCATION_IDS, CINEMATIC_CAMERA_KEYS, computeTargetCamera} from './location-presets.mjs';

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
  assert.deepEqual(out.storyboard.storyPalette, {primary: '#1e293b', accent: '#f59e0b', shadow: '#0f172a'});
  assert.deepEqual(out.storyboard.heroProps, []);
  assert.equal(out.storyboard.beats.length, 2);

  const b1 = out.storyboard.beats[0];
  assert.equal(b1.subShots.length, 2);
  assert.equal(b1.subShots[0].atProgress, 0);
  assert.equal(b1.subShots[1].atProgress, 0.54);
  assert.notEqual(b1.subShots[0].eyelineTarget, 'camera_lens');
  assert.notEqual(b1.subShots[1].eyelineTarget, 'camera_lens');
  assert.equal(b1.lighting, undefined);
  assert.equal(b1.insertCard, undefined);
  assert.ok(Array.isArray(b1.actors.mc.moveFrom) && Array.isArray(b1.actors.mc.moveTo));
  assert.equal(b1.actors.mc.faceEnd, 'shocked');
  assert.notEqual(b1.actors.mc.eyelineTarget, 'camera_lens');

  const b2 = out.storyboard.beats[1];
  assert.notDeepEqual(b2.camera, b1.camera, 'anti-repeat must rotate away from repeated establishingWide');
  assert.notEqual(b2.subShots[0].cameraPreset, b1.subShots[1].cameraPreset, 'anti-repeat must rotate across beats');
});

test('in_this_town strips forced presets and bans cone/novelty hats', () => {
  const sampleGen = {
    title: 'Role Clean Cast',
    characters: [
      {id: 'mc', name: 'Kael', outfit: 'Street_Hoodie_Green', hair: 'Black_Messy_Anime', hatPath: 'assets/accessories/hats/Traffic_Cone_99.glb'},
      {id: 'rival', name: 'Vex', outfit: 'Police_Blue', hair: 'Bacon_Brown', hatPath: 'assets/accessories/hats/Police_Hat_14.glb'},
      {id: 'ally', name: 'Nora', outfit: 'School_Blazer_Girl', hair: 'Blonde_Bob', hatPath: 'assets/accessories/hats/Cake_13.glb'},
    ],
    beats: [
      {
        scene: 'hook',
        speaker: 'narrator',
        text: 'In this town, every promise is written on a wooden sign plaque.',
        location: 'RobloxTown_Day',
        mcSlot: 'center', mcPose: 'holdUp', mcHeldProp: 'key', mcFace: 'neutral',
        rivalSlot: 'right', rivalPose: 'crossedArms', rivalFace: 'smug',
        allySlot: 'left', allyPose: 'peek', allyFace: 'ohMy',
      },
    ],
  };
  const noisyPresets = [
    {id: 'preset_cone', hatPath: 'assets/accessories/hats/Sombrero_08.glb', outfit: 'Chef_Checkered'},
    {id: 'preset_party', hatPath: 'assets/accessories/hats/Swirly_Rainbow_28.glb', outfit: 'Worker_HiVis'},
    {id: 'preset_cake', hatPath: 'assets/accessories/hats/Cake_13.glb', outfit: 'Pilot_Captain'},
  ];
  const out = buildFilesFromGenerated(sampleGen, town, 'RobloxTown_Day', {chosenPresets: noisyPresets});
  assert.equal(out.storyboard.characters[0].presetId, undefined);
  assert.equal(out.storyboard.characters[0].hatPath, null);
  assert.equal(out.storyboard.characters[0].outfit, 'Street_Hoodie_Green');
  assert.equal(out.storyboard.characters[1].hatPath, 'assets/accessories/hats/Police_Hat_14.glb');
  assert.equal(out.storyboard.characters[2].hatPath, null);
});

test('in_this_town supports shots[], heroProps insertText, heldProp, and bans camera_lens eyelines', () => {
  const sampleGen = {
    title: 'The Locked Easel',
    storyPalette: {primary: '#112233', accent: '#ffaa00', shadow: '#0a0f1a'},
    heroProps: [
      {
        id: 'easel_1',
        type: 'easel_canvas',
        position: [-2.4, 0, -3.1],
        scale: 1.15,
        color: '#f59e0b',
        insertText: ['LINE 1', 'LINE 2', 'LINE 3', 'LINE 4', 'LINE 5 DROPPED'],
      },
      {
        id: 'lock_1',
        type: 'giant_lock',
        position: [0.5, 0, -0.5], // too close to center -> pushed to midground
        scale: 1.0,
        color: '#ef4444',
        insertText: ['CLUE: 0412'],
      },
    ],
    beats: [
      {
        scene: 'hook',
        speaker: 'narrator',
        text: 'In this town, whatever you paint on an easel canvas becomes real.',
        location: 'SchoolClassroom_Day',
        shots: [
          {cameraPreset: 'establishingWide', focusTarget: 'mc', eyelineTarget: 'camera_lens'},
          {
            cameraPreset: 'macroPropInsert',
            focusTarget: 'easel_1',
            eyelineTarget: 'prop',
            actorOverrides: {
              mc: {pose: 'paint', heldProp: 'brush', eyelineTarget: 'camera_lens', face: 'woah'},
            },
          },
          {cameraPreset: 'macroPropInsert', focusTarget: 'lock_1', eyelineTarget: 'prop'}, // repeats -> rotated
        ],
        mcSlot: 'center', mcPose: 'paint', mcHeldProp: 'brush', mcEyelineTarget: 'camera_lens', mcFace: 'neutral',
        rivalSlot: 'right', rivalPose: 'reach', rivalHeldProp: 'invalid_prop', rivalEyelineTarget: 'mc', rivalFace: 'angry',
        allySlot: 'left', allyPose: 'crouch', allyHeldProp: 'flashlight', allyEyelineTarget: 'prop', allyFace: 'scared',
      },
    ],
  };

  const out = buildFilesFromGenerated(sampleGen, town, 'SchoolClassroom_Day', {});
  assert.deepEqual(out.storyboard.storyPalette, {primary: '#112233', accent: '#ffaa00', shadow: '#0a0f1a'});
  assert.equal(out.storyboard.heroProps.length, 2);
  assert.equal(out.storyboard.heroProps[0].insertText.length, 4);
  assert.equal(out.storyboard.heroProps[0].type, 'easel_canvas');
  assert.equal(out.storyboard.heroProps[1].type, 'giant_lock');

  const b1 = out.storyboard.beats[0];
  assert.equal(b1.subShots.length, 3);
  assert.equal(b1.subShots[1].cameraPreset, 'macroPropInsert');
  assert.equal(b1.subShots[1].focusTarget, 'easel_1');
  assert.notEqual(b1.subShots[0].eyelineTarget, 'camera_lens');
  assert.notEqual(b1.subShots[1].actorOverrides.mc.eyelineTarget, 'camera_lens');
  assert.equal(b1.subShots[1].actorOverrides.mc.pose, 'paint');
  assert.equal(b1.subShots[1].actorOverrides.mc.heldProp, 'brush');
  assert.notEqual(b1.subShots[2].cameraPreset, b1.subShots[1].cameraPreset);

  assert.equal(b1.actors.mc.heldProp, 'brush');
  assert.ok(VALID_HELD_PROPS.includes(b1.actors.mc.heldProp));
  assert.notEqual(b1.actors.mc.eyelineTarget, 'camera_lens');
  assert.equal(b1.actors.rival.heldProp, undefined);
  assert.equal(b1.actors.ally.heldProp, 'flashlight');
});

test('computeTargetCamera clamps inside roomBounds and frames actor in upper 60%', () => {
  assert.ok(CINEMATIC_CAMERA_KEYS.includes('macroPropInsert'));
  const bounds = {minX: -3.2, maxX: 3.2, minY: 1.2, maxY: 3.6, minZ: -4.0, maxZ: 4.0};
  const cam = computeTargetCamera({
    slotPos: [2.8, 0, 2.5],
    cameraPreset: 'establishingWide',
    roomBounds: bounds,
  });
  for (const kf of [cam.start, cam.end]) {
    assert.ok(kf.pos[0] >= bounds.minX && kf.pos[0] <= bounds.maxX, `x out of bounds: ${kf.pos[0]}`);
    assert.ok(kf.pos[1] >= bounds.minY && kf.pos[1] <= bounds.maxY, `y out of bounds: ${kf.pos[1]}`);
    assert.ok(kf.pos[2] >= bounds.minZ && kf.pos[2] <= bounds.maxZ, `z out of bounds: ${kf.pos[2]}`);
    assert.ok(kf.lookAt[1] >= 1.75 && kf.lookAt[1] <= 2.25, `lookAt.y should target chest/head: ${kf.lookAt[1]}`);
  }

  const propCam = computeTargetCamera({
    propPos: [-2.4, 0, -3.1],
    cameraPreset: 'macroPropInsert',
    roomBounds: bounds,
  });
  assert.equal(propCam.start.lookAt[0], -2.4);
  assert.equal(propCam.start.lookAt[2], -3.1);
  assert.ok(propCam.start.pos[2] >= bounds.minZ && propCam.start.pos[2] <= bounds.maxZ);
  // Verify exact 9:16 screenY projection of focal prop center (py + 1.15) is inside [0.08, 0.62]
  for (const kf of [propCam.start, propCam.end]) {
    const f = [kf.lookAt[0] - kf.pos[0], kf.lookAt[1] - kf.pos[1], kf.lookAt[2] - kf.pos[2]];
    const flen = Math.hypot(...f);
    const fn = f.map((v) => v / flen);
    const r = [-fn[2], 0, fn[0]];
    const rlen = Math.hypot(...r);
    const rn = r.map((v) => v / rlen);
    const u = [
      rn[1] * fn[2] - rn[2] * fn[1],
      rn[2] * fn[0] - rn[0] * fn[2],
      rn[0] * fn[1] - rn[1] * fn[0],
    ];
    const p = [-2.4 - kf.pos[0], 1.15 - kf.pos[1], -3.1 - kf.pos[2]];
    const pz = p[0] * fn[0] + p[1] * fn[1] + p[2] * fn[2];
    const py = p[0] * u[0] + p[1] * u[1] + p[2] * u[2];
    const ndcY = py / (pz * Math.tan((kf.fov * Math.PI) / 360));
    const screenY = (1 - ndcY) / 2;
    assert.ok(screenY >= 0.08 && screenY <= 0.62, `macroPropInsert screenY out of safe range: ${screenY}`);
  }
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
  assert.equal(out.storyboard.heroProps, undefined);
  const b1 = out.storyboard.beats[0];
  assert.equal(b1.subShots, undefined);
  assert.equal(b1.lighting, undefined);
  assert.equal(b1.insertCard, undefined);
  assert.equal(b1.actors.mc.moveFrom, undefined);
  assert.equal(b1.actors.mc.faceEnd, undefined);
  assert.equal(b1.actors.mc.heldProp, undefined);
  assert.equal(b1.actors.mc.eyelineTarget, undefined);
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

test('in_this_town enforces >= 3 distinct locations across a 16-beat single-location input', () => {
  const beats = Array.from({length: 16}, (_, i) => ({
    scene: i === 0 ? 'hook' : i === 15 ? 'finale' : 'escalation',
    speaker: i % 2 === 0 ? 'narrator' : 'mc',
    text: `Beat ${i + 1} happens in this town with the glued ballot box.`,
    location: 'RobloxTown_Day',
    cameraPreset: i % 2 === 0 ? 'establishingWide' : 'closeUpCenter',
  }));
  const out = buildFilesFromGenerated(
    {title: 'Multi Location Proof', beats},
    town,
    'RobloxTown_Day',
    {},
  );
  const uniqueLocs = new Set(out.storyboard.beats.map((b) => b.location));
  assert.ok(uniqueLocs.size >= 3, `Expected >= 3 distinct locations, got ${uniqueLocs.size}: ${[...uniqueLocs].join(', ')}`);
  assert.equal(out.storyboard.beats[0].location, 'RobloxTown_Day');
  assert.equal(out.storyboard.beats[15].location, 'RobloxTown_Day');
});

test('inferAudioDirecting binds spoken verbs/nouns and SchoolHallway clamps camera away from lockers', () => {
  const cue = inferAudioDirecting('He shouted and pointed while grabbing the flashlight by the ballot box!', [
    {id: 'hp_1', type: 'giant_lock', position: [0, 0, -2.5], insertText: ['BALLOT BOX']},
  ]);
  assert.equal(cue.pose, 'point');
  assert.equal(cue.heldProp, 'flashlight');
  assert.equal(cue.matchedProp?.id, 'hp_1');

  for (const preset of CINEMATIC_CAMERA_KEYS) {
    const cam = computeTargetCamera({
      slotPos: [0, 0, -2],
      propPos: preset === 'macroPropInsert' ? [0, 0, -2] : undefined,
      cameraPreset: preset,
      roomBounds: {minX: -4.5, maxX: 4.5, minY: 0.8, maxY: 6.6, minZ: -24.8, maxZ: 19.0},
      locationId: 'SchoolHallway_Day',
    });
    assert.ok(Math.abs(cam.start.pos[0]) <= 2.2, `${preset}.start x=${cam.start.pos[0]} too close to lockers`);
    assert.ok(Math.abs(cam.end.pos[0]) <= 2.2, `${preset}.end x=${cam.end.pos[0]} too close to lockers`);
  }
});

test('inferAudioDirecting maps spoken emotions, adjectives, and word-timed triggerProgress', () => {
  const cue = inferAudioDirecting('In the dark midnight hallway she gasped in shock holding the golden key, then smirked.', [
    {id: 'hp_key', type: 'golden_key', position: [0, 0, -2], insertText: ['GOLDEN KEY']},
  ]);
  assert.equal(cue.heldProp, 'key');
  assert.equal(cue.face, 'shocked');
  assert.equal(cue.faceEnd, 'smug');
  assert.equal(cue.moodHint, 'night');
  assert.equal(cue.matchedProp?.id, 'hp_key');
  assert.ok(typeof cue.triggerProgress === 'number' && cue.triggerProgress >= 0.18 && cue.triggerProgress <= 0.82);
});
