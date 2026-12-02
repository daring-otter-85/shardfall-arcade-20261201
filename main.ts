// SHARDFALL entrypoint (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// Run it locally the same way the grader does, with MAKEFUN_OUTPUT_DIR
// standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: game/ at most 993 files and 48 MiB, screenshots at
// most 4 files of 256 KiB each, dossier text at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of quickRefusals(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

/**
 * A short pre-flight list of the obvious refusals, so a local run says what
 * is wrong instead of only the first thing buildDossier stopped at. It reads
 * directory listings and file sizes only; buildDossier stays the authority.
 */
function quickRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string): void => {
    let names: string[];
    try {
      names = readdirSync(path);
    } catch {
      found.push(`dossier: ${path} cannot be read`);
      return;
    }
    for (const name of names) {
      const full = join(path, name);
      let st;
      try {
        st = lstatSync(full);
      } catch {
        found.push(`dossier: ${full} cannot be read`);
        continue;
      }
      entries++;
      if (st.isDirectory()) walk(full);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${name} is a symbolic link or special file`);
    }
  };
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  else if (lstatSync(join(gameDir, 'index.html')).size > 1048576) {
    found.push('dossier cap: game/index.html is over 1 MiB');
  }
  walk(gameDir);
  if (entries > 993) found.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/ files come to ${bytes} bytes (max 50331648)`);

  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
    return found;
  }
  const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3) found.push(`dossier: screenshots/ holds ${shots.length} images (need 3 or 4)`);
  if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
  }
  return found;
}
