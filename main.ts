// Glasshouse Twins — entry hand-in program (Node 22+, standard library only).
//
// The game itself is the game/ folder beside this file: plain static files that a
// desktop browser opens offline (game/index.html plus its ES modules, no library,
// no network request, every plant painted procedurally on canvas). This program
// hands the entry in: it copies game/ and screenshots/ to /output and writes
// /output/dossier.json with buildDossier from the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output, e.g.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Running it twice over the same entry produces byte-identical output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: at most 4 screenshots of 256 KiB each, a bounded game tree,
// and a dossier text budget. Only text_max_bytes shapes the dossier bytes; the
// rest make buildDossier refuse an entry the scorer would refuse anyway.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handInGlasshouse(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  const shots = join(here, 'screenshots');
  if (existsSync(shots)) cpSync(shots, join(outDir, 'screenshots'), { recursive: true });
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
}

try {
  handInGlasshouse();
  console.log(`Glasshouse Twins handed in: game/, screenshots/ and dossier.json written to ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
