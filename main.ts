// Ember Clash — the entry program (Node 22, standard library only).
//
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the kit's vendored buildDossier. The program
// runs twice in the grader and both runs must write the same bytes, so it
// does nothing time- or random-dependent: plain copies and a pure function.
//
// Serve the game locally with any static server, e.g. from this directory:
//   python3 -m http.server 8123
// then open http://localhost:8123/game/ — no build step, no network.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (see the kit's RULES.txt): at most 4
// screenshots of 256 KiB each, at most 993 files / 48 MiB under game/.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(checkTree(out).join('\n'));
  process.exitCode = 1;
}

// A short self-check of the tree, so a local run prints every problem at
// once instead of buildDossier's first refusal only.
function checkTree(dir) {
  const found = [];
  const gameDir = join(dir, 'game');
  const countTree = (path) => {
    let files = 0;
    let bytes = 0;
    for (const e of readdirSync(path, { withFileTypes: true })) {
      const p = join(path, e.name);
      if (e.isDirectory()) { const sub = countTree(p); files += sub.files; bytes += sub.bytes; }
      else if (e.isFile()) { files++; bytes += statSync(p).size; }
      else found.push(`dossier: game/${p.slice(gameDir.length + 1)} is not a plain file`);
    }
    return { files, bytes };
  };
  if (!existsSync(gameDir)) found.push('dossier: game/ is missing');
  else {
    const { files, bytes } = countTree(gameDir);
    if (files > 993) found.push(`dossier cap: game/ has ${files} files (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ is ${bytes} bytes (max 50331648)`);
    if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) found.push('dossier: screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9._-]+\.(png|jpg|jpeg)$/i.test(name)) found.push(`dossier: screenshots/${name} is not a PNG or JPEG name`);
    }
  }
  return found;
}
