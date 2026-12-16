// SEED VAULT: LAST THAW — make.fun entrypoint (Node 22).
// Copies the static game and its screenshots into the output directory and
// writes dossier.json describing the bundle for the bounty judge.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const rootDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const gameSrc = join(rootDir, 'game');
const shotsSrc = join(rootDir, 'screenshots');
const gameDest = join(outputDir, 'game');
const shotsDest = join(outputDir, 'screenshots');

mkdirSync(outputDir, { recursive: true });

if (!existsSync(join(gameSrc, 'index.html'))) {
  throw new Error(`game/index.html not found under ${rootDir}`);
}
cpSync(gameSrc, gameDest, { recursive: true });

if (existsSync(shotsSrc)) {
  cpSync(shotsSrc, shotsDest, { recursive: true });
} else {
  mkdirSync(shotsDest, { recursive: true });
  console.warn('No screenshots/ directory found; dossier will list none.');
}

// SEED VAULT: LAST THAW — 12 Vaults, 168 Differences.
// Wrong Click = 7 Minutes Closer to Meltdown. The vendored dossier builder
// reads game/ + screenshots/ under the output dir and summarises the source
// outline the judge compares: procedural canvas vaults, 15 mutation types,
// blink-compare, 2x loupe, combo scoring, vault map, report cards.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

console.log(`SEED VAULT: LAST THAW bundled to ${outputDir}`);
console.log(`Dossier written to ${dossierPath}`);
