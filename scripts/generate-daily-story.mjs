import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {LOCATION_PRESETS, LOCATION_IDS, BASE_LOCATION_IDS, CINEMATIC_CAMERA_KEYS, computeWalkEndpoints, computeTargetCamera} from './location-presets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HISTORY_PATH = path.join(ROOT, 'stories', 'history.json');

function loadCharacterPresetsFromCatalog() {
  try {
    const src = fsSync.readFileSync(path.join(ROOT, 'src', 'assets', 'catalog.ts'), 'utf8');
    const hatsMatch = src.match(/export const HATS\s*=\s*(\{[\s\S]*?\})\s*as const;/);
    const skinMatch = src.match(/export const SKIN_TONES\s*=\s*(\[[\s\S]*?\])\s*as const;/);
    const presetsMatch = src.match(
      /export const CHARACTER_PRESETS(?:\s*:\s*[^=]+)?\s*=\s*(\{[\s\S]*?\n\});/,
    );
    if (!hatsMatch || !skinMatch || !presetsMatch) {
      return {};
    }
    const hatsObj = new Function(`return (${hatsMatch[1]});`)();
    const skinArr = new Function(`return (${skinMatch[1]});`)();
    const presetsObj = new Function(
      'HATS',
      'SKIN_TONES',
      `return (${presetsMatch[1]});`,
    )(hatsObj, skinArr);
    return presetsObj && typeof presetsObj === 'object' ? presetsObj : {};
  } catch (err) {
    console.warn(`Failed to load CHARACTER_PRESETS from catalog.ts: ${err?.message || err}`);
    return {};
  }
}

const CHARACTER_PRESETS = loadCharacterPresetsFromCatalog();
const CHARACTER_PRESET_IDS = Object.keys(CHARACTER_PRESETS);

const VALID_OUTFITS = [
  'Mayor_Tuxedo',
  'Businessman_Suit',
  'Dark_Suit_Jacket',
  'Office_RedTie',
  'Police_Blue',
  'Police_Dark',
  'Security_Guard',
  'Doctor_LabCoat',
  'Hospital_Patient',
  'Teacher_Suspenders',
  'School_Blazer_Girl',
  'School_Cardigan',
  'Street_Hoodie_Green',
  'Casual_Bacon_Jacket',
  'Waiter_Vest',
  'Chef_Checkered',
  'Worker_HiVis',
  'Mechanic_Coveralls',
  'Pilot_Captain',
];

const VALID_HAIRS = [
  'Black_Messy_Anime',
  'Brown_Floof',
  'Cute_Girl',
  'Blonde',
  'Bacon_Brown',
  'Blonde_Bob',
];

const VALID_HATS = [
  'assets/accessories/hats/Dominus_Of_The_Galaxy_29.glb',
  'assets/accessories/hats/Fedora_Of_A_Peacock_s_Tail_27.glb',
  'assets/accessories/hats/Fedora_Of_The_Future_26.glb',
  'assets/accessories/hats/PirateHat_11.glb',
  'assets/accessories/hats/Police_Hat_14.glb',
  'assets/accessories/hats/ShadowMaskGiver_20.glb',
  'assets/accessories/hats/The_All_See_rs_Glasses_30.glb',
  'assets/accessories/hats/Swirly_Rainbow_28.glb',
  'assets/accessories/hats/Sombrero_08.glb',
  'assets/accessories/hats/Plant_22.glb',
  'assets/accessories/hats/Cake_13.glb',
  'assets/accessories/hats/Hat_1028604_12.glb',
  'assets/accessories/hats/Hat_1029012_04.glb',
  'assets/accessories/hats/Hat_1031481_25.glb',
  'assets/accessories/hats/Hat_1033714_10.glb',
  'assets/accessories/hats/Hat_1037158_06.glb',
  'assets/accessories/hats/Hat_1043443_17.glb',
  'assets/accessories/hats/Hat_1080981_15.glb',
  'assets/accessories/hats/Hat_1082802_05.glb',
  'assets/accessories/hats/Hat_1090406_23.glb',
  'assets/accessories/hats/Hat_1090700_03.glb',
  'assets/accessories/hats/Hat_1223118_24.glb',
  'assets/accessories/hats/Hat_1278979_18.glb',
  'assets/accessories/hats/Hat_1376459_21.glb',
  'assets/accessories/hats/Hat_1376963_19.glb',
  'assets/accessories/hats/Hat_1396351_02.glb',
];

const VALID_ARCHETYPES = ['human'];

const VALID_STORY_TONES = [
  'funny_savage',
  'dramatic_twist',
  'wholesome_karma',
  'creepy_mystery',
  'chaotic_school',
];

// Speech pace measured from a rendered story: ~4.6 words per second with am_adam_helium.
// Word targets = seconds x 4.6, with ~2 s of margin on the hard minimum so speech reaches the preset length.
// Video length comes from the speech itself (no silence padding), so these numbers set how long the video runs.
const VALID_DURATION_PRESETS = {
  standard_60s: {
    id: 'standard_60s',
    label: '60-72 seconds (minimum 60s)',
    minBeatsPrompt: 16,
    maxBeatsPrompt: 19,
    minWordsPrompt: 300,
    maxWordsPrompt: 340,
    minBeatsHard: 11,
    maxBeatsHard: 22,
    minWordsHard: 285,
    maxWordsHard: 420,
  },
  extended_75s: {
    id: 'extended_75s',
    label: '72-84 seconds',
    minBeatsPrompt: 18,
    maxBeatsPrompt: 21,
    minWordsPrompt: 375,
    maxWordsPrompt: 415,
    minBeatsHard: 12,
    maxBeatsHard: 24,
    minWordsHard: 360,
    maxWordsHard: 460,
  },
  max_88s: {
    id: 'max_88s',
    label: '80-88 seconds',
    minBeatsPrompt: 20,
    maxBeatsPrompt: 23,
    minWordsPrompt: 425,
    maxWordsPrompt: 465,
    minBeatsHard: 14,
    maxBeatsHard: 26,
    minWordsHard: 410,
    maxWordsHard: 500,
  },
};

const VALID_CAPTION_STYLES = ['classic_pop', 'bold_yellow', 'crimson_punch', 'minimal_clean'];
const VALID_TIME_OF_DAY = ['auto', 'day', 'sunset', 'night', 'morning'];
const VALID_VOICE_STYLES = ['am_adam_helium'];

const VALID_MODULAR_PROPS = [
  'street_lamp',
  'trophy_pedestal',
  'vending_machine',
  'security_desk',
  'party_arch',
  'park_bench',
  'potted_plant',
  'cafe_table',
  'bulletin_board',
  'locker_bank',
  'trash_bin',
  'easel_canvas',
  'sticky_note',
  'newspaper',
  'framed_portrait',
  'sign_plaque',
  'giant_lock',
];

export const VALID_HELD_PROPS = [
  'brush',
  'corkboard',
  'note',
  'key',
  'flashlight',
  'lock',
];

const VALID_FACES = [
  'happy',
  'closedSmile',
  'bigSmile',
  'calmSmile',
  'neutral',
  'simple',
  'smug',
  'yeah',
  'angry',
  'hmph',
  'crying',
  'scared',
  'ohMy',
  'woah',
  'shocked',
  'confused',
  'tired',
  'disgusted',
  'laugh',
];

const VALID_POSES = [
  'idle',
  'walk',
  'run',
  'talk',
  'wave',
  'shocked',
  'point',
  'sit',
  'think',
  'scared',
  'laugh',
  'angry',
  'sad',
  'nod',
  'crossedArms',
  'paint',
  'holdUp',
  'reach',
  'crouch',
  'peek',
];

const VALID_SFX = [
  'gavel',
  'thud',
  'boom',
  'tick',
  'pop',
  'chime',
  'scan',
  'warn_beep',
  'alarm',
  'siren_short',
  'siren_full',
  'cuffs',
  'soft_drop',
  'finale_swell',
];

export const GENRE_CATALOG = [
  {
    id: 'teen_outsmart',
    label: 'Clever Teen Reversals & Viral Setups',
    preferredLocations: ['SchoolHallway', 'SchoolClassroom', 'SchoolExterior', 'DanielBedroom', 'BakeryInterior', 'MansionInterior'],
    themes: [
      'a rich bully locks the MC out of the midnight bakery VIP room, until the MC reveals the deed is in their name',
      'a strict principal bans phones, so the MC puts the principal’s own secret gaming livestream on the classroom smartboard',
      'a fake friend leaks a cropped midnight text, until the MC plays the full unedited voice note over the hallway speakers',
      'a shady mayor raises town taxes to 99 percent, until the MC unlocks the mayor’s secret gold vault on livestream',
    ],
  },
  {
    id: 'workplace_drama',
    label: 'Workplace Rivalries, Startups & Office Politics',
    preferredLocations: ['VIPLounge', 'MayorsVault', 'BakeryInterior', 'MansionInterior'],
    themes: [
      'a smug coworker takes credit for the MC’s pitch in front of the boss, until the live demo reveals the MC’s watermark',
      'a manager tries to frame the MC for a missing bakery register deposit, until the security cam logs expose the manager',
      'a billionaire tech boss locks the MC out of their own invention, not knowing the MC kept the master admin key',
      'a rival employee steals the MC’s presentation slides, only for the MC to trigger the hidden live proof on the big screen',
    ],
  },
  {
    id: 'mystery_thriller',
    label: 'Late-Night Mysteries & Secret Rooms',
    preferredLocations: ['SecretSleepBunker', 'SchoolBasement', 'ShadowForest', 'MansionInterior'],
    themes: [
      'three teens get locked in the school basement after curfew, and the MC spots the hidden keypad behind the trophy case',
      'a sneaky hall monitor plants contraband in the MC’s locker, until the MC checks the reflection on the hallway security cam',
      'someone steals the golden trophy before midnight, and the MC traces the muddy footprints straight to the team captain',
      'a mysterious note lures the MC to an underground bunker, where the MC flips the trap on the mastermind',
    ],
  },
  {
    id: 'luxury_flex',
    label: 'VIP Mansions, Millionaire Flex & Karma',
    preferredLocations: ['MansionNeighborhood', 'MansionInterior', 'VIPLounge', 'MayorsVault'],
    themes: [
      'a snobby mansion host kicks the MC out for wearing a hoodie, until the valet hands the MC the keys to the rarest hypercar',
      'a fake influencer claims they own the VIP penthouse, until the MC walks in as the actual building owner',
      'a spoiled rival tries to outbid the MC at a charity auction, not realizing the MC’s card has no limit',
      'a strict country club manager bans the MC’s friend, so the MC buys the club’s lease before dinner ends',
    ],
  },
  {
    id: 'school_drama',
    label: 'High School Rivalries & Classroom Payoffs',
    preferredLocations: ['SchoolHallway', 'SchoolClassroom', 'SchoolExterior', 'BakeryInterior'],
    themes: [
      'a mean class president deletes the MC’s project file, not knowing the MC synced a live cloud backup to the projector',
      'a varsity captain steals the MC’s seat at lunch, until the coach announces the MC is the new starting captain',
      'a rumor spreads across the school hallway before first period, and the MC shuts it down with one receipt',
      'a strict substitute teacher gives everyone detention for no reason, until the principal walks in during the MC’s recording',
    ],
  },
  {
    id: 'action_heist',
    label: 'Vault Heists, Undercover Stings & Escapes',
    preferredLocations: ['MayorsVault', 'SCPContainmentLab', 'RobloxTown', 'SecretSleepBunker'],
    themes: [
      'a corrupt official hides stolen town funds inside a laser-guarded vault, and the MC swaps the briefcase in 15 seconds',
      'a rival crew tries to double-cross the MC after a museum recovery, only to find their getaway car has no keys',
      'an undercover detective poses as a delivery driver to catch the town’s slickest scammer red-handed',
      'the MC breaks into a locked office to recover a stolen scholarship check before the midnight deadline',
    ],
  },
  {
    id: 'comedy_chaos',
    label: 'Absurd Chaos, Pranks & Unhinged Karma',
    preferredLocations: ['BakeryInterior', 'RobloxTown', 'DanielBedroom', 'SchoolClassroom'],
    themes: [
      'a petty neighbor calls the cops over a lemonade stand, until the MC’s dad turns out to be the mayor’s boss',
      'a clout-chasing prankster dumps flour on the MC’s shoes, not realizing the MC is recording a live sponsor video',
      'a bakery rival swaps sugar for salt in the MC’s cake, so the MC swaps the judges’ plates at the last second',
      'a strict HOA president fines the MC for a skateboard, then trips on their own illegal lawn ornament on camera',
    ],
  },
  {
    id: 'in_this_town',
    label: 'In This Town: Strange Rules, Hidden Truths & Callback Twists',
    preferredLocations: ['RobloxTown', 'MansionNeighborhood', 'BakeryInterior', 'SchoolExterior', 'MayorsVault', 'ShadowForest'],
    // Own length range: a typed length inside it is kept, anything else (including auto) becomes random inside it.
    autoSeconds: [70, 120],
    beat1Max: 16,
    inventWhenThemesRunOut: true,
    hookRule:
      'Beat 1 ("hook_1") MUST be 16 words or fewer and start with "In this town,", "In this world,", "In this city," or "In our town,", then state ONE strange rule or trait with its consequence (never a question, never a name).',
    mcRule:
      'Main Character ("mc") is a normal first-person kid narrator with a flaw or a lack, who wins by using the town rules cleverly, not by being overpowered.',
    arcRule:
      'Build this arc across 2 to 4 different locations, sized as shares of all beats: Hook (beat 1 only) -> World and Rules (about 25%: beat 2 starts with "You see,", 3 to 5 rules each with a clear consequence, the narrator\'s flaw, a named best friend) -> Stakes (about 30%: a personal problem with a deadline, plant 2 or more small clues for the twist before the 40% mark) -> Climax (about 30%: the kid\'s plan and the confrontation with an adult or authority rival) -> Twist (about 8%: a reversal that reuses the planted clues, no new rules) -> Finale (about 7%: aftermath and a callback, last beat 25 words or fewer, no moral). Keep it PG-13 and Instagram-safe: creepy or ironic is fine, but nobody is hurt, killed or kidnapped on screen.',
    themes: [
      "every kid must check their shadow in at the library each night, and one shadow keeps coming back with muddy shoes",
      "the town clock runs ten minutes slow on purpose, and only the mayor knows what happens in the missing ten minutes",
      "you must pay for everything with a joke, and the bakery owner has not laughed in twenty years",
      "every house gets one wish a year from the old well, and the well keeper keeps the best wishes for himself",
      "you may only tell the truth on Tuesdays, and the MC has to expose a big lie on a Wednesday",
      "kids trade their dreams at a night market, and the MC sells a nightmare that keeps coming back to the buyer",
      "every kid picks a lifelong buddy at the twelve-year fair, and nobody ever picks the new kid",
      "the streetlights follow whoever is most honest, and the new principal walks home in total darkness",
      "every lie you tell turns into a pebble in your pocket, and the mayor always wears very baggy pants",
      "birthdays are rationed by the town council, and the MC has not been allowed one in three years",
      "the school ranks kids by how quiet they can stay, and the champion is secretly whispering answers",
      "every umbrella remembers who it kept dry, and a borrowed umbrella starts pointing at the thief",
      "mirrors show you one day older each night, and the richest family keeps every mirror covered",
      "the town bus only stops for people with a good reason, and one morning it stops for nobody but the MC",
      "homework is graded on how neat your handwriting is, and the teacher's own answer key is written by someone else",
      "every snowfall erases one town rule, and the mayor bans snowmen to protect his favorite rule",
      "kids earn stars on their sleeves for good deeds, and the top student's stars rub off like chalk",
      "the town fountain flows with whatever the happiest person wants, and it has been black coffee for a whole year",
      "everyone must wear a bell so nobody can sneak, and the new security chief's bell never rings",
      "lost teeth are paid for by the town bank, and the price drops every time the banker smiles",
      "every door has a password that changes daily, and the MC's grandma forgot hers and is locked in the bakery",
      "kids vote out one adult rule each summer, and this year the ballot box has been glued shut",
      "the river carries bottled messages to whoever needs them, and the MC keeps getting bottles meant for the mayor",
      "every argument must be settled by a cooking contest, and the school bully has never lost one",
      "the whole town forgets one thing every full moon, and the MC secretly writes everything down",
      "phones only work inside the library, and the librarian reads every single message",
      "every kid gets a lucky coin at birth, and the MC's coin keeps landing on the principal's desk",
      "the tallest kid becomes class captain, and the new captain has been wearing stilts under her jeans",
      "the whole town naps from one to two every afternoon, and the MC finally stays awake to see who doesn't",
      "compliments are taxed, and the tax collector keeps complimenting everyone in the square",
      "every footprint glows for a day, and the night guard's trail leads straight to the museum roof",
      "the ice cream truck plays a different song for each crime that happened that day, and today it plays seven",
      "the best painter's art comes alive for one hour, and the mayor orders a painting of a giant lock",
      "nobody may whistle after sunset, and the MC hears whistling from inside the town hall",
      "every kid's backpack weighs as much as their worries, and the MC's best friend can barely stand up",
      "the town council is chosen by a hat that floats onto someone's head, and it keeps landing on the same family",
      "anything borrowed must be returned by midnight or it turns into a rubber duck, and the duck pond keeps growing",
      "every kid can rewind one minute a year, and someone keeps rewinding the school spelling bee",
      "the only rule is be home before the fog, and the MC's dad came home one night wearing someone else's watch",
      "every song you sing is stored in the music box museum, and the curator's own box is empty",
      "the weather vane points at whoever is planning something bad, and today it points at the class president",
      "trash collectors grade every family's garbage, and the richest house somehow always scores perfect",
      "you only grow taller when you keep a promise, and the coach is shorter than every kid on the team",
      "the town map redraws itself every night, and one street keeps vanishing right where the mayor parks",
      "the junkyard man fixes anything for free, and everything he fixes starts reporting back to the mayor",
      "every handshake is a binding deal, and the MC accidentally shakes hands with the sneakiest landlord in town",
      "library late fees are paid in hours of chores, and the MC suddenly owes three whole days",
      "the ice rink only freezes for people who have never cheated, and the hockey captain skates on it every day",
      "every kid gets one free do-over ticket a year, and the principal has been printing his own",
      "yawns are contagious for a week, and someone keeps yawning on purpose right before the big math test",
    ],
  },
];

const SKIN_TONES = ['#F2CCA8', '#E6B891', '#F5DEC9', '#D9A077', '#C6865C', '#F8DFC8'];

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Themes already used in an uploaded video are skipped; videos that were never uploaded do not count.
export function pickTheme(genre, history) {
  const used = new Set(
    history.filter((h) => h.uploaded === true && h.genre === genre.id && h.theme).map((h) => h.theme),
  );
  const fresh = genre.themes.filter((t) => !used.has(t));
  if (fresh.length > 0) return {topic: pickRandom(fresh), fromList: true};
  if (genre.inventWhenThemesRunOut) {
    return {
      topic: `Invent a brand-new original premise for the "${genre.label}" genre. It must be different from all of these: ${genre.themes.join(' | ')}`,
      fromList: false,
    };
  }
  return {topic: pickRandom(genre.themes), fromList: true};
}

function stripEmojis(text) {
  return String(text ?? '')
    .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeText(text, fallback = '') {
  const cleaned = stripEmojis(text).replace(/[<>]/g, '').trim();
  return cleaned || fallback;
}

function countWords(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

function sanitizeHex(v, fallback) {
  return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : fallback;
}

const BANNED_NOVELTY_HAT_RE = /cone|party|traffic|novelty|swirly|cake|sombrero|plant/i;

function isBannedNoveltyHat(hatPath) {
  return typeof hatPath === 'string' && BANNED_NOVELTY_HAT_RE.test(hatPath);
}

function sanitizeEyelineTarget(raw, validActorIds, selfId = null) {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (s && s !== 'camera_lens') {
    if (s === 'prop' || s === 'offscreen_left' || s === 'offscreen_right') return s;
    if (Array.isArray(validActorIds) && validActorIds.includes(s) && s !== selfId) return s;
  }
  const other = Array.isArray(validActorIds) ? validActorIds.find((id) => id !== selfId) : null;
  return other || 'offscreen_right';
}

function sanitizeStoryPalette(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return {
    primary: sanitizeHex(src.primary, '#1e293b'),
    accent: sanitizeHex(src.accent, '#f59e0b'),
    shadow: sanitizeHex(src.shadow, '#0f172a'),
  };
}

function sanitizeHeroProps(rawProps) {
  if (!Array.isArray(rawProps)) return [];
  return rawProps
    .filter((p) => p && typeof p === 'object' && VALID_MODULAR_PROPS.includes(p.type))
    .slice(0, 4)
    .map((p, idx) => {
      const defaultPos =
        idx === 0
          ? [-2.6, 0, -3.2]
          : idx === 1
            ? [2.6, 0, -3.2]
            : idx === 2
              ? [0, 0, -3.8]
              : [0, 0, -4.6];
      const rawPos = Array.isArray(p.position) && p.position.length === 3 ? p.position : defaultPos;
      let px = clampNum(rawPos[0], -7.5, 7.5, defaultPos[0]);
      const py = clampNum(rawPos[1], 0, 2.5, defaultPos[1]);
      let pz = clampNum(rawPos[2], -8.5, 3.0, defaultPos[2]);
      if (Math.abs(px) < 1.8 && pz > -2.4) {
        px = px < 0 ? -2.4 : 2.4;
        pz = -3.0;
      }
      const id = sanitizeText(p.id, `hero_prop_${idx + 1}`).replace(/\s+/g, '_').slice(0, 32);
      const insertText = Array.isArray(p.insertText)
        ? p.insertText
            .map((line) => sanitizeText(String(line ?? ''), '').slice(0, 36))
            .filter(Boolean)
            .slice(0, 4)
        : [];
      return {
        id,
        type: p.type,
        position: [px, py, pz],
        scale: clampNum(p.scale, 0.6, 1.5, 1.0),
        color: sanitizeHex(p.color, '#f59e0b'),
        insertText,
      };
    });
}

const VALID_MOVES = ['enterLeft', 'enterRight', 'approachCenter', 'stepBack', 'pace', 'none'];

function sanitizeSceneProps(rawProps, allowMidground = false) {
  if (!Array.isArray(rawProps)) return [];
  return rawProps
    .filter((p) => p && typeof p === 'object' && VALID_MODULAR_PROPS.includes(p.type))
    .slice(0, 3)
    .map((p, idx) => {
      const defaultPos = allowMidground
        ? idx === 0
          ? [-2.8, 0, -3.6]
          : idx === 1
            ? [2.8, 0, -3.6]
            : [0, 0, -4.8]
        : idx === 0
          ? [-4.8, 0, -5.4]
          : idx === 1
            ? [4.8, 0, -5.4]
            : [0, 0, -7.2];
      const rawPos = Array.isArray(p.position) && p.position.length === 3 ? p.position : defaultPos;
      let px = clampNum(rawPos[0], -7.5, 7.5, defaultPos[0]);
      const py = clampNum(rawPos[1], 0, 2.5, 0);
      let pz = clampNum(rawPos[2], -8.5, 3.0, defaultPos[2]);
      if (allowMidground) {
        if (Math.abs(px) < 1.8 && pz > -2.6) {
          px = px < 0 ? -2.6 : 2.6;
          pz = -3.4;
        }
      } else if (Math.abs(px) < 2.4 && pz > -4.2) {
        px = px < 0 ? -4.5 : 4.5;
        pz = -5.2;
      }
      return {
        type: p.type,
        position: [px, py, pz],
        scale: clampNum(p.scale, 0.6, 1.4, 1.0),
        color: sanitizeHex(p.color, '#38bdf8'),
      };
    });
}

function repairJsonText(text) {
  let normalized = String(text ?? '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");

  // Escape unescaped control characters inside JSON string literals
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      const code = ch.charCodeAt(0);
      if (ch === '\n') {
        out += '\\n';
        continue;
      }
      if (ch === '\r') {
        out += '\\r';
        continue;
      }
      if (ch === '\t') {
        out += '\\t';
        continue;
      }
      if (code < 0x20) {
        out += `\\u${code.toString(16).padStart(4, '0')}`;
        continue;
      }
    }
    out += ch;
  }

  // Strip trailing commas before } or ]
  return out.replace(/,\s*([}\]])/g, '$1');
}

function parseGeminiJson(rawText) {
  const withoutFences = String(rawText ?? '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const tryParse = (str) => {
    try {
      return JSON.parse(str);
    } catch {
      return JSON.parse(repairJsonText(str));
    }
  };

  let parsed;
  try {
    parsed = tryParse(withoutFences);
  } catch {
    const start = withoutFences.indexOf('{');
    const end = withoutFences.lastIndexOf('}');
    if (start !== -1 && end > start) {
      parsed = tryParse(withoutFences.slice(start, end + 1));
    } else {
      throw new Error('Gemini returned invalid JSON');
    }
  }
  if (Array.isArray(parsed)) parsed = parsed[0];
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    if (!parsed.beats && parsed.story && typeof parsed.story === 'object') parsed = parsed.story;
    if (!parsed.beats && parsed.data && typeof parsed.data === 'object') parsed = parsed.data;
  }
  return parsed;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pick(val, allowed, fallback) {
  return allowed.includes(val) ? val : fallback;
}

async function loadHistory() {
  try {
    const raw = await fs.readFile(HISTORY_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Named presets kept for old values; any number of seconds (30-240) also works.
const PRESET_SECONDS = {standard_60s: 60, long_60s: 60, extended_75s: 75, max_88s: 88};
const AUTO_MIN_SECONDS = 63;
const AUTO_MAX_SECONDS = 150;
const DEFAULT_WORDS_PER_SECOND = 4.6;
const WORDS_PER_BEAT = 20;

export function resolveTargetSeconds(raw, genre) {
  const value = (raw || 'auto').trim().toLowerCase();
  if (genre?.autoSeconds) {
    const [lo, hi] = genre.autoSeconds;
    const typed = PRESET_SECONDS[value] ?? (/^\d+$/.test(value) ? Number(value) : NaN);
    if (typed >= lo && typed <= hi) return typed;
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }
  if (PRESET_SECONDS[value]) return PRESET_SECONDS[value];
  if (/^\d+$/.test(value)) {
    const n = Number(value);
    if (n >= 30 && n <= 240) return n;
  }
  return AUTO_MIN_SECONDS + Math.floor(Math.random() * (AUTO_MAX_SECONDS - AUTO_MIN_SECONDS + 1));
}

// Average of the last 10 measured pace values for this voice; default until there are measurements.
function paceFor(history, voiceStyle) {
  const measured = history
    .filter((h) => h.voiceStyle === voiceStyle && Number.isFinite(h.wordsPerSecond))
    .slice(-10)
    .map((h) => h.wordsPerSecond);
  if (measured.length === 0) return DEFAULT_WORDS_PER_SECOND;
  return measured.reduce((a, b) => a + b, 0) / measured.length;
}

// Word and beat targets for a length in seconds: words = seconds x pace, beats = words / 20.
function durationConfigFor(seconds, wordsPerSecond) {
  const words = Math.round(seconds * wordsPerSecond);
  const beats = Math.max(11, Math.round(words / WORDS_PER_BEAT));
  return {
    id: `${seconds}s`,
    label: `about ${seconds} seconds`,
    minBeatsPrompt: Math.max(3, Math.round(beats * 0.9)),
    maxBeatsPrompt: Math.round(beats * 1.1),
    minWordsPrompt: Math.round(words * 0.95),
    maxWordsPrompt: Math.round(words * 1.05),
    minBeatsHard: Math.max(3, Math.round(beats * 0.6)),
    maxBeatsHard: Math.round(beats * 1.4) + 2,
  };
}

async function saveHistory(history, entry) {
  const next = [...history, entry].slice(-200);
  await fs.writeFile(HISTORY_PATH, JSON.stringify(next, null, 2), 'utf8');
}

function selectGenreAndStart(history) {
  const forceGenre = process.env.FORCE_GENRE?.trim();
  const forceLocation = process.env.FORCE_LOCATION?.trim();
  const recentGenres = new Set(history.slice(-3).map((h) => h.genre));
  const recentStarts = new Set(history.slice(-6).map((h) => h.startLocation));
  const recentLocs = new Set(history.slice(-4).flatMap((h) => h.locationsUsed || []));

  const genrePool =
    forceGenre && GENRE_CATALOG.some((g) => g.id === forceGenre)
      ? GENRE_CATALOG.filter((g) => g.id === forceGenre)
      : GENRE_CATALOG.filter((g) => !recentGenres.has(g.id));
  const genre = pickRandom(genrePool.length > 0 ? genrePool : GENRE_CATALOG);

  let startLocation;
  if (forceLocation && LOCATION_IDS.includes(forceLocation)) {
    startLocation = forceLocation;
  } else if (forceLocation && BASE_LOCATION_IDS.includes(forceLocation)) {
    const matchingVariants = LOCATION_IDS.filter((id) => id.startsWith(`${forceLocation}_`));
    const freshVariants = matchingVariants.filter((id) => !recentStarts.has(id));
    startLocation = pickRandom(freshVariants.length > 0 ? freshVariants : matchingVariants);
  } else {
    const preferredVariants = LOCATION_IDS.filter((id) =>
      genre.preferredLocations.some((base) => id === base || id.startsWith(`${base}_`)),
    );
    const freshPreferred = preferredVariants.filter(
      (id) => !recentStarts.has(id) && !recentLocs.has(id),
    );
    const freshAll = LOCATION_IDS.filter((id) => !recentStarts.has(id) && !recentLocs.has(id));
    const pool =
      freshPreferred.length > 0
        ? freshPreferred
        : preferredVariants.length > 0
          ? preferredVariants
          : freshAll.length > 0
            ? freshAll
            : LOCATION_IDS;
    startLocation = pickRandom(pool);
  }
  if (!LOCATION_PRESETS[startLocation]) {
    startLocation = pickRandom(LOCATION_IDS);
  }

  return {genre, startLocation};
}

function selectCharacterPresets(history, count) {
  if (CHARACTER_PRESET_IDS.length === 0) return [];
  const recentPresets = new Set(history.slice(-10).flatMap((h) => h.presetsUsed || []));
  let pool = CHARACTER_PRESET_IDS.filter((id) => !recentPresets.has(id));
  if (pool.length < count) {
    pool = [...CHARACTER_PRESET_IDS];
  }
  const chosen = [];
  const used = new Set();
  while (chosen.length < count && used.size < pool.length) {
    const id = pickRandom(pool);
    if (used.has(id)) continue;
    used.add(id);
    const cfg = CHARACTER_PRESETS[id];
    const parts = id.split('_');
    const defaultName = parts[parts.length - 1] || id;
    chosen.push({
      id,
      defaultName,
      ...cfg,
    });
  }
  return chosen;
}

function resolveRuntimeOptions() {
  let parsedOpts = {};
  const rawOpts = process.env.OPTIONS_JSON?.trim();
  if (rawOpts) {
    try {
      const parsed = JSON.parse(rawOpts);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        parsedOpts = parsed;
      }
    } catch (err) {
      console.warn(`Invalid OPTIONS_JSON ignored: ${err?.message || err}`);
    }
  }

  const rawTone = (process.env.STORY_TONE || 'auto').trim().toLowerCase();
  const storyTone = VALID_STORY_TONES.includes(rawTone)
    ? rawTone
    : pickRandom(VALID_STORY_TONES);

  // DURATION_PRESET: a number of seconds (30-240), an old preset name, or auto (random 63-150 s).
  const targetSeconds = resolveTargetSeconds(process.env.DURATION_PRESET);
  const durationKey = `${targetSeconds}s`;

  const rawCaption = (process.env.CAPTION_STYLE || 'classic_pop').trim().toLowerCase();
  const normalizedCaption = rawCaption === 'neon_cyan' ? 'crimson_punch' : rawCaption;
  const captionStyle = VALID_CAPTION_STYLES.includes(normalizedCaption)
    ? normalizedCaption
    : 'classic_pop';

  const rawTime = (process.env.TIME_OF_DAY || 'auto').trim().toLowerCase();
  const normalizedTime = rawTime === 'neon_night' ? 'night' : rawTime;
  const timeOfDay = VALID_TIME_OF_DAY.includes(normalizedTime) ? normalizedTime : 'auto';

  const rawVoice = (process.env.VOICE_STYLE || 'am_adam_helium').trim().toLowerCase();
  const voiceStyle = VALID_VOICE_STYLES.includes(rawVoice)
    ? rawVoice
    : 'am_adam_helium';

  const rawCharCount = Number(parsedOpts.character_count);
  const characterCount = Number.isFinite(rawCharCount)
    ? Math.min(4, Math.max(2, Math.round(rawCharCount)))
    : 3;

  const rawCameraStyle = typeof parsedOpts.camera_style === 'string'
    ? parsedOpts.camera_style.trim().toLowerCase()
    : 'dynamic';
  const cameraStyle = rawCameraStyle || 'dynamic';

  const rawEndingStyle = typeof parsedOpts.ending_style === 'string'
    ? parsedOpts.ending_style.trim().toLowerCase()
    : 'twist';
  const endingStyle = rawEndingStyle || 'twist';

  return {
    storyTone,
    durationPreset: durationKey,
    targetSeconds,
    captionStyle,
    timeOfDay,
    voiceStyle,
    characterCount,
    cameraStyle,
    endingStyle,
  };
}

function buildInThisTownPrompt({
  topicHint,
  genre,
  startLocation,
  storyTone,
  endingStyle,
  durationConfig,
  minWordsWindow,
  maxWordsWindow,
  charIdsDesc,
  recentSummary,
  availableLocations,
  moodRule,
  timeOfDay,
  forceLocation,
}) {
  const startLocRule = forceLocation
    ? `Start Beat 1 in "${startLocation}".`
    : `Pick Beat 1's "location" from the allowed list to MATCH the story premise (never pick MayorsVault for a school or town street premise; default to a RobloxTown or SchoolExterior variant if unsure).`;

  return `You are a 1-of-1 viral 9:16 Roblox Shorts director mastering the signature "Gneef" storytelling style.
Genre: ${genre.label} (${genre.id}) | Story tone: ${storyTone} | Ending style: ${endingStyle}
Story premise: ${topicHint}
STRICT HUMAN-ONLY R6 CAST: Every character MUST be human (archetype: "human"). Never include robots, demons, angels, monsters, SCP anomalies, or non-human anatomy.
STRICT PG-13 RULE: ZERO deaths, kidnapping, hanging, gore, or self-harm.
STRICT NO-SLOP VISUAL RULE: ZERO VFX overlays, ZERO CSS/WebGL color-grade filters, ZERO 2D insert cards, ZERO floating UI popups/badges/emojis.

DO NOT REPEAT THESE RECENT VIDEOS (make the plot, characters, locations, palette, and props completely different):
${recentSummary || '(none yet)'}

1. STORY STRUCTURE & PACING (STRICTLY 70 to 120 seconds):
   - Generate ${durationConfig.minBeatsPrompt} to ${durationConfig.maxBeatsPrompt} beats totaling strictly between ${minWordsWindow} and ${maxWordsWindow} words (70 to 120 seconds at 4.4-4.6 w/s with am_adam_helium; Beat 1 is ${genre.beat1Max || 16} words or fewer; final beat is 25 words or fewer).
   - Narrative blueprint:
     * Open Beat 1 with "In this world..." or "In this town..." naming the absurd visual rule immediately.
     * Follow with "You see," explaining how daily life works under the rule.
     * Escalate through 3-4 concrete rules or consequences.
     * Plant 2+ specific visual clues BEFORE 40% of the story (shown on a heroProp or heldProp).
     * Land an ironic PG-13 twist that pays off the planted clues.
   - Simple, punchy spoken English teens say out loud. NO Unicode emojis anywhere.

2. ROLE-CLEAN CAST & STORY PALETTE:
   - Define ${charIdsDesc}. Each character MUST have "archetype": "human", distinct role-matched "outfit" (${VALID_OUTFITS.join(', ')}), "hair" (${VALID_HAIRS.join(', ')}), "hatPath" (default null; ONLY set a hat if strictly role-required like Police_Hat_14.glb — NEVER use traffic cones, party cones, cake, sombrero, or novelty hats), and "heightScale" (0.92 to 1.08). The hero ("mc") keeps ONE outfit all video.
   - Define "storyPalette": {"primary": "#hex", "accent": "#hex", "shadow": "#hex"} cohesive with the story mood (applied to props and wardrobe, never as a screen filter).
   - ${startLocRule} Use 2 to 4 fitting locations across the story, returning to Beat 1's landmark in the Finale.
   - Use ONLY these location IDs: ${availableLocations.join(', ')}.

3. HERO PROPS WITH READABLE IN-WORLD TEXT & LITERAL NOUN MATCHING:
   - Define 1 to 4 recurring "heroProps" from: ${VALID_MODULAR_PROPS.join(', ')}.
   - Every heroProp MUST include "id", "type", "position": [x,y,z], "scale" (0.6-1.5), "color", and "insertText" (array of 1-4 short readable lines printed directly on the 3D prop — no 2D overlay cards).
   - LITERAL NOUN MATCHING: Whenever narration names an object (easel, portrait, lock, newspaper, sticky note, sign plaque, key, brush, flashlight, corkboard), show that exact heroProp or heldProp in that shot.

4. TARGET-LOCKED SUB-SHOTS & 3/4 EYELINES (1.8-3.0s PER SHOT):
   - Every beat MUST include a "shots" array of 2 to 3 sub-shots (1.8-3.0s each) for fast, crisp cut rhythm.
   - NEVER repeat the same "cameraPreset" back-to-back across adjacent shots or beats.
   - Allowed "cameraPreset" values: ${CINEMATIC_CAMERA_KEYS.join(', ')} (use "macroPropInsert" whenever highlighting a heroProp's insertText clue!).
   - Every shot MUST specify:
     * "focusTarget": actor id ("mc", "rival", "ally", "extra") OR a heroProp "id".
     * "eyelineTarget": NEVER "camera_lens"! Only another actor id, "prop", "offscreen_left", or "offscreen_right".
     * Optional "shake": true on climax/twist impact shots.
     * Optional "actorOverrides": {"mc": {"pose": "holdUp", "heldProp": "key", "eyelineTarget": "rival", "face": "shocked"}}.
   - Also set beat-level "cameraPreset" and "cutToCamera" matching the first two shots.

5. CHARACTER ACTIONS, HELD PROPS & VERB POSES:
   - Use ONLY these character slots: "center", "left", "right", "back". Each actor in a beat MUST have a DIFFERENT slot.
   - Characters must ACT and MOVE with verb poses: ${VALID_POSES.join(', ')}.
   - Optional "<role>HeldProp" from: ${VALID_HELD_PROPS.join(', ')}.
   - Optional "<role>EyelineTarget" (NEVER "camera_lens": only another actor id, "prop", "offscreen_left", or "offscreen_right").
   - Optional "<role>Move" from: ${VALID_MOVES.join(', ')} (with pose "walk" or "run").
   - Optional "<role>FaceEnd" from VALID_FACES for mid-beat reaction changes.
   - Valid faces: ${VALID_FACES.join(', ')}. Valid sfx: ${VALID_SFX.join(', ')}.

6. MOOD & 3D PROPS:
   - ${moodRule}
   - Include 1 to 2 visible mid-ground 3D "sceneProps" from: ${VALID_MODULAR_PROPS.join(', ')}.

Return ONLY valid JSON matching this structure (no markdown fences):
{
  "title": "Short punchy title under 70 chars",
  "description": "1-2 sentence caption with #roblox #robloxstory #shorts",
  "storyPalette": {"primary": "#1e3a5f", "accent": "#f59e0b", "shadow": "#0f172a"},
  "heroProps": [
    {"id": "rule_plaque", "type": "sign_plaque", "position": [-2.6, 0, -3.2], "scale": 1.1, "color": "#f59e0b", "insertText": ["TOWN RULE #1", "NEVER LIE", "AFTER MIDNIGHT"]},
    {"id": "clue_note", "type": "sticky_note", "position": [2.6, 0, -3.0], "scale": 1.0, "color": "#facc15", "insertText": ["VAULT KEY", "BEHIND EASEL"]}
  ],
  "sceneProps": [
    {"type": "easel_canvas", "position": [-2.8, 0, -3.6], "scale": 1.0, "color": "#f59e0b"}
  ],
  "characters": [
    {"id": "mc", "name": "Kael", "archetype": "human", "outfit": "Street_Hoodie_Green", "hair": "Black_Messy_Anime", "hatPath": null, "heightScale": 1.0, "wearingShades": false},
    {"id": "rival", "name": "Mayor Vance", "archetype": "human", "outfit": "Mayor_Tuxedo", "hair": "Bacon_Brown", "hatPath": null, "heightScale": 1.06, "wearingShades": false},
    {"id": "ally", "name": "Nora", "archetype": "human", "outfit": "School_Blazer_Girl", "hair": "Blonde_Bob", "hatPath": null, "heightScale": 0.96, "wearingShades": false}
  ],
  "beats": [
    {
      "id": "hook_1",
      "scene": "hook",
      "speaker": "narrator",
      "text": "In this town, a golden sign plaque lights up whenever someone breaks a promise.",
      "sfx": "boom",
      "location": "${startLocation}",
      "mood": "${timeOfDay === 'auto' ? 'day' : timeOfDay === 'morning' ? 'day' : timeOfDay}",
      "cameraPreset": "establishingWide",
      "cutToCamera": "macroPropInsert",
      "shake": false,
      "shots": [
        {"cameraPreset": "establishingWide", "focusTarget": "mc", "eyelineTarget": "rival"},
        {"cameraPreset": "macroPropInsert", "focusTarget": "rule_plaque", "eyelineTarget": "prop", "actorOverrides": {"mc": {"pose": "point", "eyelineTarget": "prop"}}}
      ],
      "mcSlot": "center", "mcPose": "walk", "mcMove": "approachCenter", "mcHeldProp": "note", "mcEyelineTarget": "rival", "mcFace": "neutral", "mcFaceEnd": "shocked",
      "rivalSlot": "right", "rivalPose": "crossedArms", "rivalMove": "none", "rivalEyelineTarget": "mc", "rivalFace": "smug",
      "allySlot": "left", "allyPose": "peek", "allyMove": "none", "allyEyelineTarget": "prop", "allyFace": "ohMy"
    }
  ]
}`;
}

export async function generateWithLengthRetry({
  models,
  basePrompt,
  minWordsTarget = 0,
  maxWordsTarget = Infinity,
  minWordsPrompt = 0,
  callModel,
  parseAndBuild,
  deadlineMs = Date.now() + 360000,
  maxAttemptsPerModel = 3,
  onLog = console.log,
}) {
  let bestResult = null;
  let bestDist = Infinity;
  let lastErr = '';

  const distFromWindow = (words) => {
    if (minWordsTarget > 0 && words < minWordsTarget) return minWordsTarget - words;
    if (Number.isFinite(maxWordsTarget) && words > maxWordsTarget) return words - maxWordsTarget;
    return 0;
  };

  for (const model of models) {
    let retriedForLength = false;
    let activePrompt = basePrompt;

    for (let attempt = 0; attempt < maxAttemptsPerModel; attempt++) {
      if (Date.now() >= deadlineMs) {
        lastErr = lastErr || 'Model generation timed out after 6 minutes';
        break;
      }
      onLog(`Calling model: ${model} (attempt ${attempt + 1}/${maxAttemptsPerModel})`);
      try {
        const rawText = await callModel(model, activePrompt, Math.max(1000, deadlineMs - Date.now()));
        const result = parseAndBuild(rawText);
        const words = result?.historyEntry?.wordCount ?? 0;
        const dist = distFromWindow(words);

        if (!bestResult || dist < bestDist) {
          bestResult = result;
          bestDist = dist;
        }

        if (dist === 0) {
          return result;
        }

        const tooShort = minWordsTarget > 0 && words < minWordsTarget;
        const windowLabel = Number.isFinite(maxWordsTarget)
          ? `${minWordsTarget}–${maxWordsTarget} words (70–120s)`
          : `at least ${minWordsPrompt || minWordsTarget} words`;
        onLog(
          `${tooShort ? 'Short' : 'Long'} script from ${model}: ${words} words (target ${windowLabel})`,
        );
        if (!retriedForLength && attempt < maxAttemptsPerModel - 1) {
          retriedForLength = true;
          activePrompt = tooShort
            ? `${basePrompt}\n\nIMPORTANT LENGTH CORRECTION: Your previous script was only ${words} words (under 70 seconds). Rewrite the full JSON so total words are between ${windowLabel}.`
            : `${basePrompt}\n\nIMPORTANT LENGTH CORRECTION: Your previous script was ${words} words (over 2 minutes). Tighten the full JSON so total words are between ${windowLabel}.`;
          continue;
        }
        // Still outside window on this model — move on to the next stronger model.
        break;
      } catch (err) {
        lastErr = err?.message || String(err);
        if (err?.fatalForModel) {
          break;
        }
        if (attempt < maxAttemptsPerModel - 1 && err?.retryDelayMs) {
          await sleep(err.retryDelayMs);
        }
      }
    }
  }

  if (bestResult) {
    onLog(`Using closest script collected (${bestResult.historyEntry?.wordCount ?? 0} words) after exhausting models/budget.`);
    return bestResult;
  }
  throw new Error(lastErr || 'Story generation failed');
}

async function callGemini(apiKey, topicHint, genre, startLocation, history, options) {
  const isInThisTown = genre?.id === 'in_this_town';
  const {
    storyTone,
    durationConfig,
    timeOfDay,
    characterCount,
    cameraStyle,
    endingStyle,
    chosenPresets = [],
  } = options;
  const startCamera =
    cameraStyle === 'wide'
      ? 'establishingWide'
      : pickRandom(['centerMedium', 'leftMedium', 'rightMedium', 'establishingWide']);
  const recentSummary = history
    .slice(-5)
    .map((h) => `- "${h.title}" (genre: ${h.genre}, start: ${h.startLocation}, presets: ${(h.presetsUsed || []).join('/')})`)
    .join('\n');

  const charIdsDesc =
    characterCount === 2
      ? '2 named human characters: "mc" and "rival"'
      : characterCount === 4
        ? '4 named human characters: "mc", "rival", "ally", and "extra"'
        : '3 named human characters: "mc", "rival", and "ally"';

  const castPresetHint = chosenPresets.length > 0
    ? `Suggested character presets (keep archetype "human" and these distinct styles/names):\n` +
      chosenPresets
        .map((p, idx) => {
          const role = ['mc', 'rival', 'ally', 'extra'][idx] || 'extra';
          return `- ${role}: presetId="${p.id}", name="${p.defaultName}", outfit="${p.outfit}", hair="${p.hair}"`;
        })
        .join('\n')
    : '';

  const preferredVariants = LOCATION_IDS.filter(
    (id) =>
      id === startLocation ||
      genre.preferredLocations.some((base) => id.startsWith(`${base}_`)),
  );
  const extraVariants = LOCATION_IDS.filter((id) => !preferredVariants.includes(id)).slice(0, 15);
  const availableLocations = [...new Set([startLocation, ...preferredVariants.slice(0, 20), ...extraVariants])];

  const moodRule =
    timeOfDay === 'auto'
      ? 'Choose beat "mood" from "day", "sunset", "night", or "alert" to match the scene.'
      : `Keep beat "mood" aligned with "${timeOfDay === 'morning' ? 'day' : timeOfDay}" (unless a brief "alert" moment fits).`;

  const wps = options.wordsPerSecond || DEFAULT_WORDS_PER_SECOND;
  const minWordsWindow = Math.round(70 * wps);
  const maxWordsWindow = Math.round(120 * wps);

  const prompt = isInThisTown
    ? buildInThisTownPrompt({
        topicHint,
        genre,
        startLocation,
        storyTone,
        endingStyle,
        durationConfig,
        minWordsWindow,
        maxWordsWindow,
        charIdsDesc,
        castPresetHint,
        recentSummary,
        availableLocations,
        moodRule,
        timeOfDay,
        forceLocation: Boolean(process.env.FORCE_LOCATION?.trim()),
      })
    : `You are a creative viral 9:16 Roblox Shorts director for ages 13-18.
Genre: ${genre.label} (${genre.id})
Story tone: ${storyTone}
Ending style: ${endingStyle}
Camera style: ${cameraStyle}
Story premise: ${topicHint}
STRICT HUMAN-ONLY R6 CAST: Every character MUST be human (archetype: "human"). Never include robots, demons, angels, monsters, SCP anomalies, or non-human anatomy.
${castPresetHint}

DO NOT REPEAT THESE RECENT VIDEOS (make the plot, characters, locations, and visual vibe completely different):
${recentSummary || '(none yet)'}

STRICT RULES:
1. ${genre.hookRule || 'Beat 1 ("hook_1") MUST be < 12 words, dropping straight into action/conflict or a cheeky PG-13 Instagram-safe hook. NO slow "In this town..." setups.'} Start Beat 1 in "${startLocation}" with cameraPreset "${startCamera}".
2. ${genre.mcRule || 'Main Character ("mc") MUST be confident, composed, clever, or overpowered (smug, crossedArms, yeah, calmSmile) who outsmarts or dominates the rival/villain.'}
3. SIMPLE, EASY ENGLISH ONLY: Short, punchy words teens say out loud. NO complex formal vocabulary.
4. HUMAN CHARACTER DESIGN:
   - Define ${charIdsDesc}.
   - Every character MUST have "archetype": "human", varied "outfit" (${VALID_OUTFITS.join(', ')}), "hair" (${VALID_HAIRS.join(', ')}), optional "hatPath" (${VALID_HATS.slice(0, 14).join(', ')}), and "heightScale" (0.92 to 1.08).
5. MODULAR 3D SCENE PROPS & FLOATING HEAD NUMBERS:
   - You may include "sceneProps" at the top level or per beat (1 to 3 props) from: ${VALID_MODULAR_PROPS.join(', ')}, placed on the sides/background (e.g. [-4.8, 0, -5.4] or [4.8, 0, -5.4]) with a hex "color".
   - If the story involves a counter, score, or timer above characters' heads, include optional per-beat "mcHeadNumber", "rivalHeadNumber", "allyHeadNumber" (short string/number <= 8 chars) and optional hex color.
6. NO Unicode emojis anywhere. Clean English dialogue & narration only.
7. DURATION & PACING (${durationConfig.label}): Generate ${durationConfig.minBeatsPrompt} to ${durationConfig.maxBeatsPrompt} beats totaling roughly ${durationConfig.minWordsPrompt} to ${durationConfig.maxWordsPrompt} words across all beats. Each beat must be 18 to 22 words of dialogue or narration (beat 1 is the exception: ${genre.beat1Max ? `${genre.beat1Max} words or fewer` : 'under 12 words'}). Short beats make the video too short.
8. ${genre.arcRule || `Build a crisp 5-part arc across 2 to 4 different locations: Hook -> Escalation -> Twist -> Confrontation -> Payoff (${endingStyle} ending).`}
9. ${moodRule}
10. Use ONLY these location IDs: ${availableLocations.join(', ')}.
11. Use ONLY these camera presets per beat: "establishingWide", "centerMedium", "leftMedium", "rightMedium". (Whenever a character speaks, frame that character's slot!)
12. Use ONLY these character slots: "center", "left", "right", "back". Each actor in a beat MUST have a DIFFERENT slot!
13. Use ONLY these poses: ${VALID_POSES.join(', ')}.
14. Use ONLY these faces: ${VALID_FACES.join(', ')}.
15. Use ONLY these sfx: ${VALID_SFX.join(', ')}.

Return ONLY valid JSON matching this structure (no markdown fences):
{
  "title": "Short punchy title under 70 chars",
  "description": "1-2 sentence caption with #roblox #robloxstory #shorts",
  "sceneProps": [
    {"type": "park_bench", "position": [-4.8, 0, -5.4], "scale": 1.0, "color": "#92400e"}
  ],
  "characters": [
    {"id": "mc", "name": "Kael", "archetype": "human", "outfit": "Street_Hoodie_Green", "hair": "Black_Messy_Anime", "hatPath": null, "heightScale": 1.0, "wearingShades": true},
    {"id": "rival", "name": "Vex", "archetype": "human", "outfit": "Mayor_Tuxedo", "hair": "Bacon_Brown", "hatPath": null, "heightScale": 1.04, "wearingShades": false},
    {"id": "ally", "name": "Nora", "archetype": "human", "outfit": "School_Blazer_Girl", "hair": "Blonde_Bob", "hatPath": null, "heightScale": 0.96, "wearingShades": false}
  ],
  "beats": [
    {
      "id": "hook_1",
      "scene": "hook",
      "speaker": "narrator",
      "text": "He locked the VIP door, not knowing I owned the building.",
      "sfx": "boom",
      "location": "${startLocation}",
      "mood": "${timeOfDay === 'auto' ? 'day' : timeOfDay === 'morning' ? 'day' : timeOfDay}",
      "cameraPreset": "${startCamera}",
      "mcSlot": "center", "mcPose": "crossedArms", "mcFace": "smug",
      "rivalSlot": "right", "rivalPose": "angry", "rivalFace": "angry",
      "allySlot": "left", "allyPose": "shocked", "allyFace": "ohMy"
    }
  ]
}`;

  const modelsToTry = process.env.GEMINI_MODEL?.trim()
    ? [process.env.GEMINI_MODEL.trim()]
    : [
        'gemini-3.5-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.6-flash',
        'gemini-3.8-flash',
      ];

  const maxAttemptsPerModel = 3;
  const geminiDeadline = Date.now() + 360000; // 6 min budget for all Gemini models and attempts
  const minWordsTarget = isInThisTown ? minWordsWindow : 0;
  const maxWordsTarget = isInThisTown ? maxWordsWindow : Infinity;
  let lastErr = '';
  try {
    return await generateWithLengthRetry({
      models: modelsToTry,
      basePrompt: prompt,
      minWordsTarget,
      maxWordsTarget,
      minWordsPrompt: durationConfig?.minWordsPrompt || 0,
      deadlineMs: geminiDeadline,
      maxAttemptsPerModel,
      parseAndBuild: (rawText) => buildFilesFromGenerated(parseGeminiJson(rawText), genre, startLocation, options),
      callModel: async (model, activePrompt, timeoutMs) => {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({
            contents: [{parts: [{text: activePrompt}]}],
            generationConfig: {
              temperature: 0.95,
              maxOutputTokens: 16384,
              responseMimeType: 'application/json',
            },
          }),
        });

        if (!res.ok) {
          const errBody = await res.text();
          const msg = `Gemini API failed for ${model} (${res.status}): ${errBody.slice(0, 400)}`;
          console.warn(msg);
          const err = new Error(msg);
          if ([400, 401, 403, 404, 429, 503].includes(res.status)) err.fatalForModel = true;
          else err.retryDelayMs = 1200;
          throw err;
        }

        const data = await res.json();
        const parts = Array.isArray(data?.candidates?.[0]?.content?.parts)
          ? data.candidates[0].content.parts
          : [];
        const nonThoughtTexts = parts
          .filter((p) => p && !p.thought && typeof p.text === 'string' && p.text.trim())
          .map((p) => p.text);
        const rawText =
          nonThoughtTexts.length > 0
            ? nonThoughtTexts[nonThoughtTexts.length - 1]
            : parts.find((p) => typeof p?.text === 'string')?.text;
        if (!rawText) {
          const err = new Error(`Gemini returned empty response for ${model}`);
          err.retryDelayMs = 1000;
          throw err;
        }
        return rawText;
      },
    });
  } catch (err) {
    lastErr = err?.message || String(err);
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    console.warn(`${lastErr}. Falling back to OpenRouter`);
    const models = process.env.OPENROUTER_MODEL?.trim()
      ? [process.env.OPENROUTER_MODEL.trim()]
      : ['z-ai/glm-5.3:free', 'google/gemma-4-31b-it:free', 'google/gemma-4-26b-a4b-it:free'];
    const orDeadline = Date.now() + 360000; // 6 min budget for all OpenRouter models
    for (const model of models) {
      if (Date.now() >= orDeadline) {
        lastErr = 'OpenRouter timed out after 6 minutes';
        break;
      }
      try {
        const raw = await callOpenRouter(openRouterKey, prompt, model, orDeadline);
        return buildFilesFromGenerated(parseGeminiJson(raw), genre, startLocation, options);
      } catch (err) {
        lastErr = `OpenRouter error for ${model}: ${err?.message || err}`;
        console.warn(lastErr);
      }
    }
  }

  throw new Error(lastErr || 'Gemini API failed');
}

// shortcut: one attempt per OpenRouter model, no retries; add retries if 429s show up in logs
async function callOpenRouter(apiKey, prompt, model, deadline) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`},
    signal: AbortSignal.timeout(Math.max(1000, deadline - Date.now())),
    body: JSON.stringify({
      model,
      messages: [{role: 'user', content: prompt}],
      temperature: 0.95,
      max_tokens: 8192,
      response_format: {type: 'json_object'},
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter failed for ${model} (${res.status}): ${(await res.text()).slice(0, 400)}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error(`OpenRouter returned empty response for ${model}`);
  console.log(`Story generated with OpenRouter model: ${model}`);
  return text;
}

function sanitizeCharacterDef(raw, fallbackId, fallbackName, defaultShades = false, presetConfig = null, isInThisTown = false) {
  let hatPath =
    typeof raw?.hatPath === 'string' && VALID_HATS.includes(raw.hatPath)
      ? raw.hatPath
      : presetConfig?.hatPath && VALID_HATS.includes(presetConfig.hatPath)
        ? presetConfig.hatPath
        : null;
  if (isInThisTown && (!hatPath || isBannedNoveltyHat(hatPath) || isBannedNoveltyHat(raw?.hatPath))) {
    hatPath = null;
  }

  const outfit = pick(
    raw?.outfit,
    VALID_OUTFITS,
    presetConfig?.outfit && VALID_OUTFITS.includes(presetConfig.outfit)
      ? presetConfig.outfit
      : pickRandom(VALID_OUTFITS),
  );
  const hair = pick(
    raw?.hair,
    VALID_HAIRS,
    presetConfig?.hair && VALID_HAIRS.includes(presetConfig.hair)
      ? presetConfig.hair
      : pickRandom(VALID_HAIRS),
  );

  return {
    id: fallbackId,
    name: sanitizeText(raw?.name, presetConfig?.defaultName || fallbackName),
    presetId: presetConfig?.id || undefined,
    outfit,
    hair,
    hatPath,
    skinColor: sanitizeHex(raw?.skinColor, presetConfig?.skinColor || pickRandom(SKIN_TONES)),
    archetype: 'human',
    heightScale: clampNum(raw?.heightScale, 0.92, 1.12, 1.0),
    wearingShades: typeof raw?.wearingShades === 'boolean' ? raw.wearingShades : defaultShades,
    accentColor: presetConfig?.accentColor ? sanitizeHex(presetConfig.accentColor, '#1e293b') : undefined,
    outfitTrim: presetConfig?.outfitTrim
      ? typeof presetConfig.outfitTrim === 'string' || Array.isArray(presetConfig.outfitTrim)
        ? presetConfig.outfitTrim
        : {
            ...presetConfig.outfitTrim,
            accentColor: sanitizeHex(
              raw?.outfitTrim?.accentColor || presetConfig.accentColor,
              '#1e293b',
            ),
          }
      : {
          collar: true,
          belt: true,
          cuffs: fallbackId === 'mc',
          accentColor: sanitizeHex(raw?.outfitTrim?.accentColor, '#1e293b'),
        },
    details: presetConfig?.details || (fallbackId === 'mc' ? {watch: true} : undefined),
  };
}

function wordProgressForRegex(text, regex) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return null;
  for (let i = 0; i < words.length; i++) {
    if (regex.test(words[i].toLowerCase().replace(/[^a-z0-9]/g, ''))) {
      return Math.max(0.18, Math.min(0.82, i / words.length));
    }
  }
  return null;
}

export function inferAudioDirecting(text, heroProps = []) {
  const lower = String(text || '').toLowerCase();
  let pose = null;
  if (/\b(run|ran|running|chase|chased|flee|fled|rush|rushed)\b/.test(lower)) pose = 'run';
  else if (/\b(sneak|sneaked|tiptoe|crept|creep)\b/.test(lower)) pose = 'crouch';
  else if (/\b(point|pointed|accuse|accused|shout|shouted|yell|yelled|warn|warned)\b/.test(lower)) pose = 'point';
  else if (/\b(paint|painted|draw|drew|sketch|sketched)\b/.test(lower)) pose = 'paint';
  else if (/\b(hold|held|lift|lifted|wave|waved|show|showed|grab|grabbed)\b/.test(lower)) pose = 'holdUp';
  else if (/\b(peek|peeked|spy|spied|watch|watched)\b/.test(lower)) pose = 'peek';
  else if (/\b(laugh|laughed|chuckle|chuckled|grin|grinned)\b/.test(lower)) pose = 'laugh';
  else if (/\b(gasp|gasped|freeze|froze|shock|shocked|horrif)\b/.test(lower)) pose = 'shocked';
  else if (/\b(cry|cried|sob|sobbed|weep|wept)\b/.test(lower)) pose = 'sad';
  else if (/\b(angry|furious|glare|glared|rage|slammed|slam)\b/.test(lower)) pose = 'angry';
  else if (/\b(whisper|whispered|wonder|wondered|think|thought|confused)\b/.test(lower)) pose = 'think';

  let heldProp = null;
  let heldPropRegex = null;
  if (/\b(flashlight|torch)\b/.test(lower)) { heldProp = 'flashlight'; heldPropRegex = /^(flashlight|torch)$/; }
  else if (/\b(key|keys)\b/.test(lower)) { heldProp = 'key'; heldPropRegex = /^(key|keys)$/; }
  else if (/\b(note|receipt|paper|letter|charter|slip)\b/.test(lower)) { heldProp = 'note'; heldPropRegex = /^(note|receipt|paper|letter|charter|slip)$/; }
  else if (/\b(corkboard|board|bulletin)\b/.test(lower)) { heldProp = 'corkboard'; heldPropRegex = /^(corkboard|board|bulletin)$/; }
  else if (/\b(lock|chain|box|ballot|padlock)\b/.test(lower)) { heldProp = 'lock'; heldPropRegex = /^(lock|chain|box|ballot|padlock)$/; }
  else if (/\b(brush|paint)\b/.test(lower)) { heldProp = 'brush'; heldPropRegex = /^(brush|paint)$/; }

  // Facial expressions matched directly from spoken emotion/reaction cues
  const FACE_RULES = [
    {re: /\b(scream|screamed|gasp|gasped|shock|shocked|froze|frozen|horrif|stunned|dead silence)\b/, face: 'shocked'},
    {re: /\b(scared|terrified|afraid|fear|panic|panicked|trembl|shaking)\b/, face: 'scared'},
    {re: /\b(cry|cried|tears?|sob|sobbed|heartbroken)\b/, face: 'crying'},
    {re: /\b(furious|angry|mad|rage|glare|glared|snapped|yell|yelled|shout|shouted)\b/, face: 'angry'},
    {re: /\b(laugh|laughed|hilarious|giggle)\b/, face: 'laugh'},
    {re: /\b(smirk|smirked|sneer|proud|easy|owned)\b/, face: 'smug'},
    {re: /\b(grin|grinned|smile|smiled|happy|excited|cheer)\b/, face: 'bigSmile'},
    {re: /\b(confused|weird|strange|what|huh|wait)\b/, face: 'confused'},
    {re: /\b(suspicious|whisper|whispered|secret|quiet|jealous|hmph)\b/, face: 'hmph'},
    {re: /\b(woah|whoa|giant|huge|massive|impossible)\b/, face: 'woah'},
    {re: /\b(disgust|gross|ew|rotten|sick)\b/, face: 'disgusted'},
    {re: /\b(tired|exhaust|sleepy|sleeping|yawn)\b/, face: 'tired'},
    {re: /\b(relief|relieved|calm|safe|finally)\b/, face: 'calmSmile'},
  ];
  const matchedFaces = [];
  for (const rule of FACE_RULES) {
    const m = lower.match(rule.re);
    if (m && !matchedFaces.some((x) => x.face === rule.face)) {
      matchedFaces.push({face: rule.face, index: m.index ?? 0});
    }
  }
  matchedFaces.sort((a, b) => a.index - b.index);
  const face = matchedFaces[0]?.face || null;
  const faceEnd = matchedFaces.length >= 2 ? matchedFaces[matchedFaces.length - 1].face : null;

  // Adjectives -> natural mood/lighting intensity hint (no VFX/filters)
  let moodHint = null;
  if (/\b(dark|dim|shadow|midnight|night|storm|stormy|freezing|cold|alarm|red)\b/.test(lower)) {
    moodHint = /\b(alarm|storm|stormy|danger|panic|red)\b/.test(lower) ? 'alert' : 'night';
  } else if (/\b(sunset|golden|warm|amber|evening|dusk)\b/.test(lower)) {
    moodHint = 'sunset';
  } else if (/\b(bright|morning|sunny|daylight|sunrise)\b/.test(lower)) {
    moodHint = 'morning';
  }

  let matchedProp = null;
  let propTriggerRegex = heldPropRegex;
  if (Array.isArray(heroProps) && heroProps.length > 0) {
    for (const hp of heroProps) {
      const tokens = [
        ...(String(hp.type || '').split('_')),
        ...((Array.isArray(hp.insertText) ? hp.insertText.join(' ') : '').toLowerCase().split(/[^a-z0-9]+/)),
      ].filter((t) => t.length >= 4);
      const hitTok = tokens.find((tok) => lower.includes(tok));
      if (hitTok) {
        matchedProp = hp;
        propTriggerRegex = new RegExp(hitTok, 'i');
        break;
      }
    }
    if (!matchedProp && /\b(ballot|lock|plaque|note|easel|canvas|portrait|newspaper|board)\b/.test(lower)) {
      matchedProp = heroProps[0];
      propTriggerRegex = /^(ballot|lock|plaque|note|easel|canvas|portrait|newspaper|board)$/;
    }
  }

  const triggerProgress =
    (propTriggerRegex ? wordProgressForRegex(lower, propTriggerRegex) : null) ??
    (matchedFaces[0] ? Math.max(0.2, Math.min(0.78, matchedFaces[0].index / Math.max(1, lower.length))) : null);

  return {pose, heldProp, matchedProp, face, faceEnd, moodHint, triggerProgress};
}

export function buildFilesFromGenerated(gen, genre, startLocation, options = {}) {
  if (!gen || typeof gen !== 'object' || Array.isArray(gen)) {
    throw new Error('Generated story payload is not a JSON object');
  }

  const durationConfig =
    options.durationConfig || VALID_DURATION_PRESETS.standard_60s;
  const captionStyle = options.captionStyle || 'classic_pop';
  const timeOfDay = options.timeOfDay || 'auto';
  const voiceStyle = options.voiceStyle || 'am_adam_helium';
  const storyTone = options.storyTone || 'funny_savage';
  const cameraStyle = options.cameraStyle || 'dynamic';
  const characterCount = clampNum(options.characterCount, 2, 4, 3);

  const title = sanitizeText(gen.title, 'He Locked the Door... Big Mistake').slice(0, 90);
  const description = sanitizeText(
    gen.description,
    `${title} #roblox #robloxstory #shorts #reels`,
  ).slice(0, 4000);

  let mcDef = {};
  let rivalDef = {};
  let allyDef = {};
  let extraDef = null;
  if (Array.isArray(gen.characters)) {
    const rawChars = gen.characters.filter((c) => c && typeof c === 'object');
    mcDef = rawChars.find((c) => c.id === 'mc') || rawChars[0] || {};
    rivalDef = rawChars.find((c) => c.id === 'rival') || rawChars[1] || {};
    allyDef = rawChars.find((c) => c.id === 'ally') || rawChars[2] || {};
    extraDef = rawChars.find((c) => c.id === 'extra') || rawChars[3] || null;
  } else if (gen.characters && typeof gen.characters === 'object') {
    mcDef = gen.characters.mc || {};
    rivalDef = gen.characters.rival || {};
    allyDef = gen.characters.ally || {};
    extraDef = gen.characters.extra || null;
  }

  const isInThisTown = genre?.id === 'in_this_town';
  const chosenPresets = options.chosenPresets || [];
  const characters = [
    sanitizeCharacterDef(mcDef, 'mc', 'Kael', false, isInThisTown ? null : (chosenPresets[0] || null), isInThisTown),
    sanitizeCharacterDef(rivalDef, 'rival', 'Vex', false, isInThisTown ? null : (chosenPresets[1] || null), isInThisTown),
  ];
  if (characterCount >= 3) {
    characters.push(
      sanitizeCharacterDef(allyDef, 'ally', 'Nora', false, isInThisTown ? null : (chosenPresets[2] || null), isInThisTown),
    );
  }
  if (characterCount >= 4) {
    characters.push(
      sanitizeCharacterDef(extraDef || {}, 'extra', 'Zane', false, isInThisTown ? null : (chosenPresets[3] || null), isInThisTown),
    );
  }

  const ttsBeats = [];
  const storyboardBeats = [];

  const validBeats = Array.isArray(gen.beats)
    ? gen.beats.filter((b) => b && typeof b === 'object')
    : [];
  // Accept whatever Gemini returns. Video length is set by the speech (TTS), not by a word count.
  const rawBeats = validBeats.slice(0, durationConfig.maxBeatsHard);
  if (rawBeats.length === 0) {
    throw new Error(`No beats generated for ${durationConfig.id}`);
  }

  const boundedBeats = rawBeats.map((b) => ({
    ...b,
    _sanitizedText: sanitizeText(b.text, 'Wait until you see what happened next.'),
  }));

  const topSceneProps = sanitizeSceneProps(gen.sceneProps, isInThisTown);
  const storyPalette = isInThisTown ? sanitizeStoryPalette(gen.storyPalette) : undefined;
  const heroProps = isInThisTown ? sanitizeHeroProps(gen.heroProps) : undefined;
  const locationsUsed = new Set();
  const hasAlly = characterCount >= 3;
  const hasExtra = characterCount >= 4;
  const validActorIds = ['mc', 'rival', ...(hasAlly ? ['ally'] : []), ...(hasExtra ? ['extra'] : [])];
  let prevCamKey = null;

  const resolveLocationId = (rawLoc, fallback) => {
    if (typeof rawLoc === 'string' && LOCATION_PRESETS[rawLoc]) return rawLoc;
    if (typeof rawLoc === 'string' && rawLoc.trim()) {
      const needle = rawLoc.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const keys = Object.keys(LOCATION_PRESETS);
      const exactBase = keys.find((k) => {
        const base = (LOCATION_PRESETS[k]?.baseLocation || k.split('_')[0]).toLowerCase().replace(/[^a-z0-9]/g, '');
        return base === needle || k.toLowerCase().replace(/[^a-z0-9]/g, '') === needle;
      });
      if (exactBase) return exactBase;
      const partial = keys.find((k) => {
        const base = (LOCATION_PRESETS[k]?.baseLocation || k.split('_')[0]).toLowerCase().replace(/[^a-z0-9]/g, '');
        return needle.length >= 4 && (base.includes(needle) || needle.includes(base));
      });
      if (partial) return partial;
    }
    return fallback;
  };

  let beatLocations = boundedBeats.map((b) => resolveLocationId(b.location, startLocation));
  if (isInThisTown && boundedBeats.length >= 4 && new Set(beatLocations).size < 3) {
    const startBase = LOCATION_PRESETS[startLocation]?.baseLocation || startLocation.split('_')[0];
    const allKeys = Object.keys(LOCATION_PRESETS);
    const preferredBases = Array.isArray(genre?.preferredLocations) ? genre.preferredLocations : [];
    const pickVariantForBase = (base) =>
      allKeys.find((k) => k === `${base}_GoldenHour`) ||
      allKeys.find((k) => k === `${base}_Day`) ||
      allKeys.find((k) => (LOCATION_PRESETS[k]?.baseLocation || k.split('_')[0]) === base);

    const extras = [];
    const usedBases = new Set([startBase]);
    for (const base of preferredBases) {
      if (usedBases.has(base)) continue;
      const v = pickVariantForBase(base);
      if (v) {
        extras.push(v);
        usedBases.add(base);
        if (extras.length >= 2) break;
      }
    }
    for (const k of allKeys) {
      if (extras.length >= 2) break;
      const base = LOCATION_PRESETS[k]?.baseLocation || k.split('_')[0];
      if (!usedBases.has(base)) {
        extras.push(k);
        usedBases.add(base);
      }
    }
    const locB = extras[0] || startLocation;
    const locC = extras[1] || locB;
    const n = boundedBeats.length;
    beatLocations = boundedBeats.map((_, i) => {
      const r = i / n;
      if (i === 0 || i === n - 1 || r < 0.25 || r >= 0.85) return startLocation;
      if (r < 0.55) return locB;
      return locC;
    });
  }

  boundedBeats.forEach((b, idx) => {
    const id = `beat_${idx + 1}`;
    const locId = beatLocations[idx];
    locationsUsed.add(locId);
    const preset = LOCATION_PRESETS[locId];

    const usedSlots = new Set();
    const claimSlot = (preferred, fallbackOrder) => {
      for (const s of [preferred, ...fallbackOrder]) {
        if (s && preset.slots[s] && !usedSlots.has(s)) {
          usedSlots.add(s);
          return s;
        }
      }
      return 'center';
    };

    const mcSlot = claimSlot(b.mcSlot, ['center', 'left', 'right', 'back']);
    const rivalSlot = claimSlot(b.rivalSlot, ['right', 'left', 'center', 'back']);
    const allySlot = hasAlly ? claimSlot(b.allySlot, ['left', 'back', 'right', 'center']) : null;
    const extraSlot = hasExtra ? claimSlot(b.extraSlot, ['back', 'right', 'left', 'center']) : null;
    const roleSlotMap = {
      mc: mcSlot,
      rival: rivalSlot,
      ...(allySlot ? {ally: allySlot} : {}),
      ...(extraSlot ? {extra: extraSlot} : {}),
    };

    const validSpeakers = ['narrator', 'mc', 'rival'];
    if (hasAlly) validSpeakers.push('ally');
    if (hasExtra) validSpeakers.push('extra');
    const speaker = validSpeakers.includes(b.speaker) ? b.speaker : 'narrator';
    const pitchBoost = speaker === 'rival' ? 0.96 : speaker === 'mc' ? 1.04 : 1.0;

    let camKey = preset.cameras[b.cameraPreset] ? b.cameraPreset : 'establishingWide';
    let cam = preset.cameras[camKey];
    let subShots;

    if (isInThisTown) {
      const resolveFocusTarget = (rawFocus, fallbackRole = 'mc') => {
        const key = typeof rawFocus === 'string' ? rawFocus.trim() : '';
        const propMatch = heroProps.find((p) => p.id === key || p.type === key);
        if (propMatch) {
          return {focusTarget: propMatch.id, slotPos: null, slotRotY: 0, propPos: propMatch.position};
        }
        if (key && roleSlotMap[key] && preset.slots[roleSlotMap[key]]) {
          const sl = preset.slots[roleSlotMap[key]];
          return {focusTarget: key, slotPos: sl.pos, slotRotY: sl.rotY || 0, propPos: null};
        }
        const role = roleSlotMap[fallbackRole] ? fallbackRole : 'mc';
        const fallbackSlot = preset.slots[roleSlotMap[role]] || preset.slots.center;
        return {
          focusTarget: role,
          slotPos: fallbackSlot?.pos || [0, 0, 0],
          slotRotY: fallbackSlot?.rotY || 0,
          propPos: null,
        };
      };

      const rotation = ['closeUpCenter', 'overShoulderRight', 'lowAngleHero', 'overShoulderLeft', 'highAngleWide', 'closeUpLeft', 'macroPropInsert'];
      const ensureNoRepeat = (desired) => {
        let next = CINEMATIC_CAMERA_KEYS.includes(desired) && preset.cameras[desired] ? desired : rotation[0];
        if (next === prevCamKey) {
          next = rotation.find((k) => k !== prevCamKey && preset.cameras[k]) || next;
        }
        prevCamKey = next;
        return next;
      };

      const sanitizeActorOverrides = (rawOverrides) => {
        if (!rawOverrides || typeof rawOverrides !== 'object' || Array.isArray(rawOverrides)) return undefined;
        const cleaned = {};
        for (const role of validActorIds) {
          const ov = rawOverrides[role];
          if (!ov || typeof ov !== 'object') continue;
          const entry = {};
          if (typeof ov.pose === 'string' && VALID_POSES.includes(ov.pose)) entry.pose = ov.pose;
          if (typeof ov.face === 'string' && VALID_FACES.includes(ov.face)) entry.face = ov.face;
          if (typeof ov.heldProp === 'string' && VALID_HELD_PROPS.includes(ov.heldProp)) entry.heldProp = ov.heldProp;
          if (typeof ov.eyelineTarget === 'string') {
            entry.eyelineTarget = sanitizeEyelineTarget(ov.eyelineTarget, validActorIds, role);
          }
          if (Object.keys(entry).length > 0) cleaned[role] = entry;
        }
        return Object.keys(cleaned).length > 0 ? cleaned : undefined;
      };

      const rawShots = Array.isArray(b.shots)
        ? b.shots.filter((s) => s && typeof s === 'object').slice(0, 4)
        : [];

      const isTenseBeat = b.shake === true || b.scene === 'twist' || b.scene === 'climax';
      const defaultFocusRole = speaker !== 'narrator' && roleSlotMap[speaker] ? speaker : 'mc';

      if (rawShots.length > 0) {
        subShots = rawShots.map((s, sIdx) => {
          const shotCamKey = ensureNoRepeat(s.cameraPreset || (sIdx === 0 ? b.cameraPreset : b.cutToCamera));
          const focus = resolveFocusTarget(
            s.focusTarget,
            shotCamKey === 'macroPropInsert' && heroProps[0] ? heroProps[0].id : defaultFocusRole,
          );
          const targeted = computeTargetCamera({
            slotPos: focus.slotPos,
            slotRotY: focus.slotRotY,
            propPos: focus.propPos,
            cameraPreset: shotCamKey,
            roomBounds: preset.roomBounds || null,
            locationId: locId,
          });
          const eyelineTarget = sanitizeEyelineTarget(
            s.eyelineTarget,
            validActorIds,
            focus.propPos ? null : focus.focusTarget,
          );
          const actorOverrides = sanitizeActorOverrides(s.actorOverrides);
          const atProgress = sIdx === 0 ? 0 : Math.round((sIdx / rawShots.length) * 100) / 100;
          const shouldShake = s.shake === true || (sIdx === rawShots.length - 1 && (isTenseBeat || shotCamKey === 'dutchTension'));
          return {
            atProgress,
            cameraPreset: shotCamKey,
            focusTarget: focus.focusTarget,
            eyelineTarget,
            start: targeted.start,
            end: targeted.end,
            ...(shouldShake ? {shake: sIdx === 0 ? 0.03 : 0.035} : {}),
            ...(actorOverrides ? {actorOverrides} : {}),
          };
        });
      } else {
        // Backward-compatible fallback for b.cameraPreset / b.cutToCamera
        const firstCamKey = ensureNoRepeat(b.cameraPreset);
        const cutCandidates = ['closeUpCenter', 'closeUpLeft', 'closeUpRight', 'overShoulderRight', 'lowAngleHero', 'dutchTension'];
        const desiredCut =
          preset.cameras[b.cutToCamera] && b.cutToCamera !== firstCamKey
            ? b.cutToCamera
            : cutCandidates.find((k) => k !== firstCamKey && preset.cameras[k]) || firstCamKey;
        const secondCamKey = ensureNoRepeat(desiredCut);

        const firstFocus = resolveFocusTarget(b.focusTarget, defaultFocusRole);
        const secondFocus = resolveFocusTarget(b.cutFocusTarget || b.focusTarget, defaultFocusRole);
        const cam1 = computeTargetCamera({
          slotPos: firstFocus.slotPos,
          slotRotY: firstFocus.slotRotY,
          propPos: firstFocus.propPos,
          cameraPreset: firstCamKey,
          roomBounds: preset.roomBounds || null,
          locationId: locId,
        });
        const cam2 = computeTargetCamera({
          slotPos: secondFocus.slotPos,
          slotRotY: secondFocus.slotRotY,
          propPos: secondFocus.propPos,
          cameraPreset: secondCamKey,
          roomBounds: preset.roomBounds || null,
          locationId: locId,
        });
        const isTense = isTenseBeat || secondCamKey === 'dutchTension';
        subShots = [
          {
            atProgress: 0,
            cameraPreset: firstCamKey,
            focusTarget: firstFocus.focusTarget,
            eyelineTarget: sanitizeEyelineTarget(b.eyelineTarget, validActorIds, firstFocus.propPos ? null : firstFocus.focusTarget),
            start: cam1.start,
            end: cam1.end,
            ...(b.shake === true ? {shake: 0.03} : {}),
          },
          {
            atProgress: 0.54,
            cameraPreset: secondCamKey,
            focusTarget: secondFocus.focusTarget,
            eyelineTarget: sanitizeEyelineTarget(b.cutEyelineTarget || b.eyelineTarget, validActorIds, secondFocus.propPos ? null : secondFocus.focusTarget),
            start: cam2.start,
            end: cam2.end,
            ...(isTense ? {shake: 0.035} : {}),
          },
        ];
      }

      const audioCue = inferAudioDirecting(b._sanitizedText, heroProps);
      if (
        audioCue.matchedProp &&
        subShots.length >= 2 &&
        !subShots.some((s) => s.cameraPreset === 'macroPropInsert')
      ) {
        const propCam = computeTargetCamera({
          propPos: audioCue.matchedProp.position,
          cameraPreset: 'macroPropInsert',
          roomBounds: preset.roomBounds || null,
          locationId: locId,
        });
        subShots[1] = {
          ...subShots[1],
          ...(typeof audioCue.triggerProgress === 'number' ? {atProgress: Number(audioCue.triggerProgress.toFixed(2))} : {}),
          cameraPreset: 'macroPropInsert',
          focusTarget: audioCue.matchedProp.id,
          eyelineTarget: 'prop',
          start: propCam.start,
          end: propCam.end,
        };
      }

      camKey = subShots[0].cameraPreset;
      cam = {start: subShots[0].start, end: subShots[0].end};
    }

    ttsBeats.push({
      id,
      scene: String(b.scene || (idx === 0 ? 'hook' : 'escalation')),
      speaker,
      text: b._sanitizedText,
      sfx: pick(b.sfx, VALID_SFX, 'pop'),
      pitchBoost,
    });

    const sanitizeHeadNum = (v) => {
      if (v === undefined || v === null) return undefined;
      const s = sanitizeText(String(v), '').slice(0, 10);
      return s || undefined;
    };

    const makeActor = (role, slotName, defaultPose, defaultFace, defaultHeadColor) => {
      const pose = pick(b[`${role}Pose`], VALID_POSES, defaultPose);
      const face = pick(b[`${role}Face`], VALID_FACES, defaultFace);
      const headNum = sanitizeHeadNum(b[`${role}HeadNumber`]);
      const baseActor = {
        pos: preset.slots[slotName].pos,
        rotY: preset.slots[slotName].rotY,
        pose,
        face,
        ...(headNum ? {headNumber: headNum, headNumberColor: sanitizeHex(b[`${role}HeadNumberColor`], defaultHeadColor)} : {}),
      };
      if (isInThisTown) {
        const rawMove = b[`${role}Move`];
        const moveKind =
          typeof rawMove === 'string' && VALID_MOVES.includes(rawMove) && rawMove !== 'none'
            ? rawMove
            : pose === 'walk' || pose === 'run'
              ? 'approachCenter'
              : null;
        if (moveKind) {
          const endpoints = computeWalkEndpoints(preset.slots[slotName].pos, moveKind, Boolean(preset.isInterior));
          if (endpoints) {
            baseActor.moveFrom = endpoints.moveFrom;
            baseActor.moveTo = endpoints.moveTo;
          }
        }
        const rawFaceEnd = b[`${role}FaceEnd`];
        if (typeof rawFaceEnd === 'string' && VALID_FACES.includes(rawFaceEnd) && rawFaceEnd !== face) {
          baseActor.faceEnd = rawFaceEnd;
        }
        const rawHeldProp = b[`${role}HeldProp`];
        const cue = inferAudioDirecting(b._sanitizedText, heroProps);
        if (typeof rawHeldProp === 'string' && VALID_HELD_PROPS.includes(rawHeldProp)) {
          baseActor.heldProp = rawHeldProp;
        } else if (role === (speaker !== 'narrator' ? speaker : 'mc')) {
          if (cue.heldProp && VALID_HELD_PROPS.includes(cue.heldProp)) {
            baseActor.heldProp = cue.heldProp;
          }
          if (baseActor.pose === 'idle' && cue.pose && VALID_POSES.includes(cue.pose)) {
            baseActor.pose = cue.pose;
          }
        }
        if (role === (speaker !== 'narrator' ? speaker : 'mc')) {
          if (baseActor.face === 'neutral' && cue.face && VALID_FACES.includes(cue.face)) {
            baseActor.face = cue.face;
          }
          if (!baseActor.faceEnd && cue.faceEnd && VALID_FACES.includes(cue.faceEnd) && cue.faceEnd !== baseActor.face) {
            baseActor.faceEnd = cue.faceEnd;
          }
        }
        baseActor.eyelineTarget = sanitizeEyelineTarget(b[`${role}EyelineTarget`], validActorIds, role);
      }
      return baseActor;
    };

    const actors = {
      mc: makeActor('mc', mcSlot, 'crossedArms', 'smug', '#facc15'),
      rival: makeActor('rival', rivalSlot, 'talk', 'angry', '#ef4444'),
    };
    if (hasAlly && allySlot) {
      actors.ally = makeActor('ally', allySlot, 'idle', 'neutral', '#38bdf8');
    }
    if (hasExtra && extraSlot) {
      actors.extra = makeActor('extra', extraSlot, 'idle', 'neutral', '#a855f7');
    }

    const defaultMood =
      timeOfDay === 'auto'
        ? 'day'
        : timeOfDay === 'morning'
          ? 'day'
          : timeOfDay;
    const beatProps = sanitizeSceneProps(b.sceneProps, isInThisTown);
    const resolvedMood = ['day', 'night', 'sunset', 'alert'].includes(b.mood)
      ? timeOfDay !== 'auto' && b.mood !== 'alert'
        ? defaultMood
        : b.mood
      : defaultMood;
    const beatEntry = {
      id,
      location: locId,
      mood: resolvedMood,
      camera: cam,
      sceneProps: beatProps.length > 0 ? beatProps : topSceneProps,
      actors,
    };
    if (isInThisTown) {
      beatEntry.speaker = speaker;
      beatEntry.subShots = subShots;
    }
    storyboardBeats.push(beatEntry);
  });

  const bgSeedBase = Math.floor(10000 + Math.random() * 89000);
  const presetsUsed = characters.map((c) => c.presetId).filter(Boolean);

  return {
    ttsScript: {
      title,
      captionStyle,
      timeOfDay,
      voiceStyle,
      storyTone,
      cameraStyle,
      beats: ttsBeats,
    },
    storyboard: {
      title,
      description,
      genre: genre?.id || 'custom',
      captionStyle,
      timeOfDay,
      voiceStyle,
      storyTone,
      cameraStyle,
      bgSeedBase,
      ...(isInThisTown ? {storyPalette, heroProps} : {}),
      sceneProps: topSceneProps,
      characters,
      beats: storyboardBeats,
    },
    historyEntry: {
      timestamp: new Date().toISOString(),
      genre: genre?.id || 'custom',
      startLocation: storyboardBeats[0]?.location || startLocation,
      locationsUsed: [...locationsUsed],
      presetsUsed,
      archetypesUsed: ['human'],
      title,
      targetSeconds: options.targetSeconds,
      voiceStyle,
      wordCount: boundedBeats.reduce((n, b) => n + countWords(b._sanitizedText), 0),
      // speechSeconds and wordsPerSecond are added by the TTS step after it renders the voice.
    },
  };
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.log('GEMINI_API_KEY not set — keeping existing stories/dynamic-story.json');
    return;
  }

  const history = await loadHistory();
  const options = resolveRuntimeOptions();
  options.chosenPresets = selectCharacterPresets(history, options.characterCount);
  options.wordsPerSecond = paceFor(history, options.voiceStyle);
  const {genre, startLocation} = selectGenreAndStart(history);
  // Length is resolved again once the genre is known, so genres with their own range get it.
  if (genre.autoSeconds) {
    options.targetSeconds = resolveTargetSeconds(process.env.DURATION_PRESET, genre);
    options.durationPreset = `${options.targetSeconds}s`;
  }
  options.durationConfig = durationConfigFor(options.targetSeconds, options.wordsPerSecond);
  const customTopic = process.env.CUSTOM_TOPIC?.trim();
  const picked = customTopic ? null : pickTheme(genre, history);
  const topic = customTopic || picked.topic;

  console.log(
    `Generating Roblox Short [genre=${genre.id}, tone=${options.storyTone}, duration=${options.durationPreset}, start=${startLocation}, presets=${options.chosenPresets.map((p) => p.id).join(',')}] for topic: "${topic}"`,
  );
  const {ttsScript, storyboard, historyEntry} = await callGemini(
    apiKey,
    topic,
    genre,
    startLocation,
    history,
    options,
  );

  await fs.mkdir(path.join(ROOT, 'stories'), {recursive: true});
  await fs.mkdir(path.join(ROOT, 'src', 'data'), {recursive: true});

  await fs.writeFile(
    path.join(ROOT, 'stories', 'dynamic-story.json'),
    JSON.stringify(ttsScript, null, 2),
    'utf8',
  );
  await fs.writeFile(
    path.join(ROOT, 'src', 'data', 'dynamic-storyboard.json'),
    JSON.stringify(storyboard, null, 2),
    'utf8',
  );
  // "uploaded" is set to true by the workflow only after a real YouTube or Instagram upload.
  await saveHistory(history, {...historyEntry, theme: picked?.fromList ? topic : null, uploaded: false});

  console.log(
    `Generated "${ttsScript.title}" (${ttsScript.beats.length} beats, ${ttsScript.beats.reduce((n, b) => n + countWords(b.text), 0)} words, archetypes: ${historyEntry.archetypesUsed.join(', ')})`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
