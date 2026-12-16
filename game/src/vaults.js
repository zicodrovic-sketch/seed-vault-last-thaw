// The 12 vaults, their procedural scenes, and the 14 deterministic
// differences hidden in each (12 x 14 = 168 total). Pure data + generation:
// no DOM access, so this module can be imported and verified under Node.

import { makeRng } from './rng.js';

export const DIFFS_PER_VAULT = 14;
export const THAW_START_MINUTES = 84;
export const WRONG_CLICK_MINUTES = 7;
export const HINT_MINUTES = 3;

// Each vault: a crop, its origin, a storage temperature, a distinct palette
// and a centrepiece silhouette painted on the back wall.
export const VAULTS = [
  { crop: 'Arctic Oat', origin: 'Svalbard, Norway', temp: -18, piece: 'wheat',
    wall: ['#1E3A5F', '#12263F'], shelf: '#33506E', accent: '#BAE6FD',
    jars: ['#D9A441', '#B7791F', '#E7C46A', '#8A5A2B', '#C98F3D'] },
  { crop: 'Highland Barley', origin: 'Tibet Plateau', temp: -20, piece: 'grain',
    wall: ['#14352E', '#0C2420'], shelf: '#1F4A3E', accent: '#6EE7B7',
    jars: ['#7FB069', '#588157', '#A3B18A', '#3A5A40', '#DAD7CD'] },
  { crop: 'Desert Sorghum', origin: 'Sahel, Niger', temp: -16, piece: 'pod',
    wall: ['#3B2A1A', '#241708'], shelf: '#5C4023', accent: '#FCD34D',
    jars: ['#E07A3F', '#C65D21', '#F2B880', '#9C4A1A', '#E8C39E'] },
  { crop: 'Andean Quinoa', origin: 'Altiplano, Bolivia', temp: -19, piece: 'flower',
    wall: ['#33204A', '#1D1230'], shelf: '#4A3068', accent: '#DDD6FE',
    jars: ['#C77DFF', '#9D4EDD', '#E0AAFF', '#7B2CBF', '#F3E8FF'] },
  { crop: 'Fjord Rye', origin: 'Geiranger, Norway', temp: -21, piece: 'fern',
    wall: ['#12303E', '#0A1E28'], shelf: '#1D4A5E', accent: '#7DD3FC',
    jars: ['#4EA8DE', '#5390D9', '#90E0EF', '#2C6E9B', '#CAF0F8'] },
  { crop: 'Steppe Millet', origin: 'Kazakh Steppe', temp: -17, piece: 'root',
    wall: ['#2E3312', '#1B1F0A'], shelf: '#454E1E', accent: '#D9F99D',
    jars: ['#A7C957', '#6A994E', '#DDE5B6', '#386641', '#F2E8CF'] },
  { crop: 'Volcanic Taro', origin: 'Vanuatu Islands', temp: -15, piece: 'tuber',
    wall: ['#3A1C1C', '#221010'], shelf: '#5A2B2B', accent: '#FCA5A5',
    jars: ['#E76F51', '#D1495B', '#F4A261', '#9E2B25', '#FFE8D6'] },
  { crop: 'Monsoon Rice', origin: 'Mekong Delta', temp: -18, piece: 'leaf',
    wall: ['#0F3326', '#081F16'], shelf: '#1B4D38', accent: '#A7F3D0',
    jars: ['#2EC4B6', '#15917B', '#B8F1E4', '#0B6E5D', '#EFFFFA'] },
  { crop: 'Sahara Date Palm', origin: 'Siwa Oasis, Egypt', temp: -14, piece: 'vine',
    wall: ['#3D2E10', '#251B08'], shelf: '#5E4718', accent: '#FDE68A',
    jars: ['#F59E0B', '#D97706', '#FCD34D', '#92400E', '#FEF3C7'] },
  { crop: 'Taiga Buckwheat', origin: 'Yakutia, Siberia', temp: -22, piece: 'berry',
    wall: ['#1B2A4A', '#101A30'], shelf: '#2A3F68', accent: '#BFDBFE',
    jars: ['#64748B', '#94A3B8', '#CBD5E1', '#475569', '#F1F5F9'] },
  { crop: 'Alpine Lentil', origin: 'Dolomites, Italy', temp: -19, piece: 'bulb',
    wall: ['#2C1E3E', '#1A1128'], shelf: '#422E5C', accent: '#F5D0FE',
    jars: ['#E879F9', '#C026D3', '#F5D0FE', '#86198F', '#FAE8FF'] },
  { crop: 'Last Wild Wheat', origin: 'Fertile Crescent', temp: -18, piece: 'moss',
    wall: ['#123B2A', '#0A2418'], shelf: '#1D5C40', accent: '#FDE68A',
    jars: ['#059669', '#D9A441', '#34D399', '#B7791F', '#ECFDF5'] },
];

const LID_COLORS = ['#94A3B8', '#B45309', '#059669', '#7C3AED', '#DC2626', '#0EA5E9'];
const LABEL_STRIPES = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#A855F7', '#F8FAFC'];
const SEED_SHAPES = ['oval', 'round', 'long', 'speckled', 'crescent'];
const TAG_TEXTS = ['ACC-114', 'LOT 88', 'DRY 4%', 'GERM 97', 'N-204', 'VAULT OK', 'KEEP -18', 'SEAL 7'];
const CRATE_LETTERS = 'ABCDEFGHKMNPRSTW';
const VALVE_COLORS = ['#DC2626', '#F59E0B', '#059669', '#3B82F6'];

// Build the base (archive) scene for a vault. Coordinates are percentages of
// the panel (x: 0-100 left-right, y: 0-100 top-bottom) so rendering and
// hit-testing are resolution independent.
export function buildScene(vaultIndex) {
  const vault = VAULTS[vaultIndex];
  const rng = makeRng(`seed-vault-scene-${vaultIndex}`);
  const jars = [];
  const rowsY = [55, 78]; // shelf plank lines the jars stand on
  const colsX = [9, 23, 37, 51, 65, 79];
  rowsY.forEach((shelfY, row) => {
    colsX.forEach((x, col) => {
      jars.push({
        id: `jar-${row}-${col}`, kind: 'jar', x, y: shelfY,
        w: rng.range(9.5, 11), h: rng.range(14, 17),
        color: rng.pick(vault.jars), lid: rng.pick(LID_COLORS),
        stripe: rng.pick(LABEL_STRIPES), seed: rng.pick(SEED_SHAPES),
        fill: rng.range(0.45, 0.85), shape: rng.pick(['round', 'tall', 'squat']),
      });
    });
  });
  const gauges = [
    { id: 'gauge-temp', kind: 'gauge', x: 11, y: 24, r: 7.5, label: 'TEMP',
      angle: -0.9 + rng.range(-0.15, 0.15), value: vault.temp },
    { id: 'gauge-hum', kind: 'gauge', x: 89, y: 24, r: 7.5, label: 'HUM %',
      angle: 0.35 + rng.range(-0.15, 0.15), value: rng.int(28, 41) },
  ];
  const tags = [30, 50, 70].map((x, i) => ({
    id: `tag-${i}`, kind: 'tag', x, y: 15, flip: false,
    text: TAG_TEXTS[(vaultIndex * 3 + i) % TAG_TEXTS.length],
    color: rng.pick(['#FDE68A', '#BAE6FD', '#FBCFE8', '#BBF7D0']),
  }));
  const valves = [21, 79].map((x, i) => ({
    id: `valve-${i}`, kind: 'valve', x, y: 9, color: VALVE_COLORS[(vaultIndex + i) % 4],
  }));
  const sprouts = [17, 33].map((x, i) => ({
    id: `sprout-${i}`, kind: 'sprout', x, y: 91, count: rng.int(3, 6),
  }));
  const crates = [67, 83].map((x, i) => ({
    id: `crate-${i}`, kind: 'crate', x, y: 91,
    letter: CRATE_LETTERS[(vaultIndex * 2 + i * 5) % CRATE_LETTERS.length],
    color: rng.pick(['#8A5A2B', '#6B4A2A', '#9C6B30', '#5C4023']),
  }));
  const thermo = { id: 'thermo', kind: 'thermo', x: 94.5, y: 56, level: rng.range(0.3, 0.45) };
  const chart = { id: 'chart', kind: 'chart', x: 50, y: 25,
    bars: Array.from({ length: 5 }, () => rng.range(0.3, 0.95)) };
  const wheel = { id: 'wheel', kind: 'wheel', x: 50, y: 90, r: 8, spokes: 6, angle: rng.range(0, 0.5) };
  const frost = [
    { id: 'frost-0', kind: 'frost', x: 6, y: 6, scale: rng.range(0.8, 1.2), seed: rng.int(1, 9999) },
    { id: 'frost-1', kind: 'frost', x: 94, y: 8, scale: rng.range(0.8, 1.2), seed: rng.int(1, 9999) },
    { id: 'frost-2', kind: 'frost', x: 8, y: 94, scale: rng.range(0.7, 1.1), seed: rng.int(1, 9999) },
  ];
  return { vault, jars, gauges, tags, valves, sprouts, crates, thermo, chart, wheel, frost, rowsY };
}

// Every candidate mutation the thaw could make, each with the coordinates a
// click must land near and a written "tell" for the keeper's log. `alt` is
// the altered value the live panel renders instead of the archive value.
function candidates(scene, vaultIndex) {
  const rng = makeRng(`seed-vault-diffs-${vaultIndex}`);
  const { vault } = scene;
  const out = [];
  const add = (type, target, x, y, r, alt, tell) =>
    out.push({ type, target, x, y, r, alt, tell });

  scene.jars.forEach((jar, i) => {
    const cy = jar.y - jar.h / 2;
    const where = `shelf ${jar.id.split('-')[1] === '0' ? 'upper' : 'lower'}, jar ${i % 6 + 1}`;
    add('jar-color', jar.id, jar.x, cy, 6.5, rng.other(vault.jars, jar.color),
      `Jar on the ${where} changed colour — the archive tint is gone.`);
    add('jar-lid', jar.id, jar.x, jar.y - jar.h, 5, rng.other(LID_COLORS, jar.lid),
      `Lid on the ${where} jar was swapped for another colour.`);
    add('jar-label', jar.id, jar.x, cy + 2, 5.5, rng.other(LABEL_STRIPES, jar.stripe),
      `Label stripe on the ${where} jar no longer matches the ledger.`);
    add('jar-seed', jar.id, jar.x, jar.y - jar.h * 0.3, 5.5, rng.other(SEED_SHAPES, jar.seed),
      `Seeds in the ${where} jar have the wrong silhouette entirely.`);
    add('jar-missing', jar.id, jar.x, cy, 6.5, null,
      `The ${where} jar is missing — only its dust ring remains.`);
    add('jar-fill', jar.id, jar.x, jar.y - jar.h * 0.35, 5.5,
      jar.fill > 0.65 ? 0.28 : 0.92,
      `Fill level in the ${where} jar ${jar.fill > 0.65 ? 'dropped sharply' : 'rose overnight'}.`);
  });

  scene.gauges.forEach((g) => {
    const delta = rng.pick([-0.55, 0.55, -0.75, 0.75]);
    const shown = g.label === 'TEMP'
      ? `${g.value + Math.round(delta * 6)}°` : `${g.value + Math.round(delta * 22)}%`;
    const real = g.label === 'TEMP' ? `${g.value}°` : `${g.value}%`;
    add('gauge', g.id, g.x, g.y, 8, g.angle + delta,
      `${g.label} gauge needle rests at ${shown}, archive says ${real}.`);
  });

  scene.tags.forEach((tag) => {
    add('tag-flip', tag.id, tag.x, tag.y + 3, 5.5, true,
      `Hanging tag "${tag.text}" is flipped — it faced the aisle at lock-up.`);
  });

  scene.valves.forEach((v, i) => {
    add('valve-color', v.id, v.x, v.y, 5.5, rng.other(VALVE_COLORS, v.color),
      `${i === 0 ? 'Left' : 'Right'} pipe valve wheel changed colour.`);
  });

  scene.sprouts.forEach((s, i) => {
    const alt = s.count >= 5 ? s.count - 3 : s.count + 3;
    add('sprout-count', s.id, s.x, s.y - 4, 7, alt,
      `${i === 0 ? 'Left' : 'Right'} sprout tray shows ${alt} shoots, archive counted ${s.count}.`);
  });

  scene.crates.forEach((c, i) => {
    const alt = rng.other(CRATE_LETTERS.split(''), c.letter);
    add('crate-letter', c.id, c.x, c.y - 4, 7, alt,
      `${i === 0 ? 'Inner' : 'Outer'} crate stencil reads "${alt}", ledger says "${c.letter}".`);
  });

  add('thermo', 'thermo', scene.thermo.x, scene.thermo.y, 6,
    scene.thermo.level + 0.38,
    `Wall thermometer climbed — the mercury sits far above the archive mark.`);

  const barIndex = rng.int(0, 4);
  add('chart-bar', 'chart', scene.chart.x, scene.chart.y, 10,
    { bar: barIndex, height: scene.chart.bars[barIndex] > 0.6 ? 0.18 : 0.98 },
    `Germination chart bar ${barIndex + 1} was redrawn overnight.`);

  scene.frost.forEach((f, i) => {
    add('frost-shape', f.id, f.x, f.y, 8, f.scale * 1.9,
      `Frost patch ${i + 1} spread ${i === 2 ? 'across the floor corner' : 'further down the wall'} than recorded.`);
  });

  add('wheel-spokes', 'wheel', scene.wheel.x, scene.wheel.y, 8.5, 4,
    `Vault door wheel lost two spokes — archive drawing shows six.`);

  return out;
}

// Choose exactly 14 differences: seeded shuffle, at most 2 of any one type,
// never two mutations on the same target object.
export function buildDifferences(scene, vaultIndex) {
  const rng = makeRng(`seed-vault-pick-${vaultIndex}`);
  const pool = rng.shuffle(candidates(scene, vaultIndex));
  const chosen = [];
  const typeCount = {};
  const usedTargets = new Set();
  for (const cand of pool) {
    if (chosen.length >= DIFFS_PER_VAULT) break;
    if (usedTargets.has(cand.target)) continue;
    if ((typeCount[cand.type] || 0) >= 2) continue;
    // Keep click targets from overlapping each other.
    if (chosen.some((c) => Math.hypot(c.x - cand.x, (c.y - cand.y) * 0.75) < 9)) continue;
    chosen.push(cand);
    usedTargets.add(cand.target);
    typeCount[cand.type] = (typeCount[cand.type] || 0) + 1;
  }
  // Deterministic fallback (should never trigger): relax the spacing rule.
  for (const cand of pool) {
    if (chosen.length >= DIFFS_PER_VAULT) break;
    if (usedTargets.has(cand.target)) continue;
    chosen.push(cand);
    usedTargets.add(cand.target);
  }
  return chosen.map((c, i) => ({ ...c, id: `diff-${i}`, n: i + 1 }));
}

export function buildVault(vaultIndex) {
  const scene = buildScene(vaultIndex);
  return { scene, diffs: buildDifferences(scene, vaultIndex) };
}
