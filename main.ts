// SLIPSTREAM — The Last Corner: hand-in program for the best-racing-game bounty.
// The game is this repository's game/ folder: plain static files a desktop browser loads
// fully offline (game/index.html plus classic scripts, no library, no network request).
// This program copies game/ and screenshots/ into the output directory and writes
// dossier.json there with the vendored make.fun library, exactly as the kit requires.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   (run it twice: same bytes)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses anything the gate would refuse:
// at most 4 screenshots of 256 KiB, at most 993 entries and 48 MiB under game/, paths
// under game/ of at most 1000 bytes, and the dossier text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so this local run is where a
  // refusal has to be read: print the library's own words and fail loudly.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
