// Vowel Thief — the make.fun hand-in for "Build a Word Game People Want
// to Play" (Node 22, standard library only).
//
// The game itself is the static site in game/: game/index.html and its ES
// modules, no libraries and no network requests. A masked thief steals one
// vowel every ten seconds; the player guesses letters or the whole word
// from the consonants and the clue, over five rounds, before the vowels
// are gone. This file does not play the game — it only hands the game in.
//
// What it does, in order: copy game/ and screenshots/ from beside this
// file into the output directory, then write output/dossier.json, the
// summary the judge reads, with buildDossier from the vendored make.fun
// library (vendor/makefun-game.ts, unchanged from the kit).
//
// The grader runs `node main.ts` in a fresh container with no network, a
// writable /output, inside 10 seconds. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The folder this file lives in, and the folder the hand-in goes to.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, from the kit's gate: the text cap shapes how
// much of the source the dossier carries (160 KiB), and the rest refuse
// an entry the scorer itself would refuse — at most 4 screenshots, each
// at most 256 KiB; game/ at most 993 files and directories together and
// 48 MiB in all, with no path under it over 1000 bytes. game/ shares
// /output's own 1000-entry cap with screenshots/ and dossier.json, so
// these limits leave that room.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

handIn();

/** Copy the game and its screenshots out, then write the dossier. */
function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), {
    recursive: true,
    filter: skipDotfiles,
  });

  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), {
      recursive: true,
      filter: skipDotfiles,
    });
  }

  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; print every refusal, each
    // path with the cap it is over, and exit 1. The grader keeps a run's
    // output from you, so a local run (above) is where you read this
    // before you submit.
    console.error(refusalReport(outputDir, 'game', caps, err));
    process.exitCode = 1;
  }
}

// ---- dossier refusals: the same check, in every make.fun game kit ----

/**
 * A cpSync filter that keeps dotfiles out of the output folder. The
 * grader rejects any output path whose parts do not start with a letter,
 * a digit or _, so a placeholder such as screenshots/.gitkeep (or a stray
 * .DS_Store) copied into /output fails the grade run even though the
 * dossier itself ignores dotfiles. The copy roots themselves
 * ("game", "screenshots") never start with a dot, so they always pass.
 */
function skipDotfiles(src: string): boolean {
  return !basename(src).startsWith('.');
}

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each. buildDossier itself stops at the first refusal it meets; this
 * walks the same ground and collects them all, so the maker sees
 * everything wrong at once. It reads only directory listings and each
 * screenshot's first 8 bytes. `root` is the directory the kit hands in,
 * game or app.
 */
function collectRefusals(
  dir: string,
  root: 'game' | 'app',
  caps: DossierCaps,
): string[] {
  const refusals: string[] = [];
  const formatCount = (value: number): string => value.toLocaleString('en-US');

  // The game caps live under `game_…` keys, whatever `root` is called.
  const capFor = (
    kind: 'max_files' | 'max_bytes' | 'path_max_bytes',
  ): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${kind}`];

  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const listEntries = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      refusals.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // --- the game tree, walked the way buildDossier walks it ---
  const treeRoot = join(dir, root);
  const maxEntries = capFor('max_files') ?? Infinity;
  const maxTreeBytes = capFor('max_bytes') ?? Infinity;
  const maxPathBytes = capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES;

  if (!isDirectory(treeRoot)) {
    refusals.push(
      `dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`,
    );
  } else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const overlongPaths: string[] = [];
    // Entries per top-level directory, for naming where a count over the
    // cap comes from.
    const entriesByTop = new Map<string, number>();
    let entryCount = 0;

    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      const listed = listEntries(
        rel === '' ? treeRoot : join(treeRoot, rel),
        shown,
      );
      for (const entry of listed) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) {
          overlongPaths.push(
            `dossier cap: ${root}/${path} is a path of ${formatCount(pathBytes)} bytes (max ${formatCount(maxPathBytes)})`,
          );
        }
        entryCount += 1;
        const top = path.split('/')[0]!;
        const stat = lstatSync(join(treeRoot, path));
        if (stat.isDirectory()) {
          directories.push(path);
          stack.push(path);
        } else if (stat.isFile()) {
          files.push({ path, bytes: stat.size });
        } else {
          refusals.push(
            `dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`,
          );
        }
        if (rel !== '') {
          entriesByTop.set(top, (entriesByTop.get(top) ?? 0) + 1);
        }
      }
    }

    refusals.push(...overlongPaths.slice(0, 5));
    if (overlongPaths.length > 5) {
      refusals.push(
        `dossier cap: ... and ${formatCount(overlongPaths.length - 5)} more paths under ${root}/ over ${formatCount(maxPathBytes)} bytes`,
      );
    }
    if (entryCount > maxEntries) {
      const busiest = [...entriesByTop]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `${root}/${top}/ (${formatCount(count)})`);
      refusals.push(
        `dossier cap: ${root}/ has ${formatCount(entryCount)} files and directories (max ${formatCount(maxEntries)})${busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''}`,
      );
    }
    const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    if (totalBytes > maxTreeBytes) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((file) => `${root}/${file.path} (${formatCount(file.bytes)} bytes)`);
      refusals.push(
        `dossier cap: ${root}/'s files come to ${formatCount(totalBytes)} bytes (max ${formatCount(maxTreeBytes)}); the largest: ${largest.join(', ')}`,
      );
    }
    const index = files.find((file) => file.path === 'index.html');
    if (directories.includes('index.html')) {
      refusals.push(`dossier: ${root}/index.html is a directory, not the page`);
    } else if (index === undefined) {
      refusals.push(
        `dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`,
      );
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      refusals.push(
        `dossier cap: ${root}/index.html is ${formatCount(index.bytes)} bytes (max ${formatCount(INDEX_HTML_MAX_BYTES)})`,
      );
    }
  }

  // --- screenshots/: plain files whose names do not start with '.', in name order ---
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(
    caps.screenshots?.max ?? DOSSIER_MAX_IMAGES,
    DOSSIER_MAX_IMAGES,
  );
  const maxShotBytes = Math.min(
    caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES,
    DOSSIER_MAX_BYTES,
  );

  if (!isDirectory(shotsDir)) {
    refusals.push(
      'dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)',
    );
  } else {
    const shots = listEntries(shotsDir, 'screenshots/')
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) {
      refusals.push(
        'dossier: screenshots/ holds no image (the first by name is the cover)',
      );
    }
    if (shots.length > maxShots) {
      refusals.push(
        `dossier cap: screenshots/ has ${formatCount(shots.length)} files (max ${formatCount(maxShots)}): ${shots.join(', ')}`,
      );
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        refusals.push(
          `dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`,
        );
      }
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        refusals.push(
          `dossier cap: screenshots/${name} is ${formatCount(bytes)} bytes (max ${formatCount(maxShotBytes)})`,
        );
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        refusals.push(
          `dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`,
        );
      }
    }
  }

  return refusals;
}

/**
 * What main.ts prints on stderr when buildDossier refuses: every refusal
 * collectRefusals finds, then buildDossier's own words.
 */
function refusalReport(
  dir: string,
  root: 'game' | 'app',
  caps: DossierCaps,
  err: Error,
): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below
    // still name what it refused.
  }
  if (found.length === 0) {
    return `main.ts: no dossier.json written: ${err.message}`;
  }
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
