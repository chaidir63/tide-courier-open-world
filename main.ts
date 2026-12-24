/**
 * main.ts — Build script for TIDELINE COURIER make.fun entry.
 * Node 22, standard library only.
 * Copies game/ and screenshots/ from repo root to output dir, writes dossier.json.
 * Repo root resolved from this file's location (import.meta.url), NOT cwd.
 * Deterministic: same input → same bytes.
 */

import {
  readFileSync, writeFileSync, mkdirSync, existsSync,
  readdirSync, lstatSync, cpSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Resolve repository root from this file's location
const __filename = fileURLToPath(import.meta.url);
const REPO_ROOT = dirname(__filename);

// Output directory: env variable or default
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/* --- Copy a directory recursively (sorted, deterministic) --- */

function copyDirRecursive(src: string, dest: string) {
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src).sort();
  for (const entry of entries) {
    if (entry === '.git' || entry === '.gitignore') continue;
    const srcPath = join(src, entry);
    const destPath = join(dest, entry);
    const stat = lstatSync(srcPath);
    if (stat.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (stat.isFile()) {
      mkdirSync(dirname(destPath), { recursive: true });
      cpSync(srcPath, destPath, { recursive: false, overwrite: true });
    }
  }
}

/* --- Main entry point --- */

function main() {
  // 1. Create output directory
  mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log('Output directory:', OUTPUT_DIR);

  // 2. Copy game/ directory (sorted, recursive)
  const gameSrc = join(REPO_ROOT, 'game');
  const gameDest = join(OUTPUT_DIR, 'game');
  if (existsSync(gameSrc)) {
    copyDirRecursive(gameSrc, gameDest);
    console.log('Copied game/ → game/');
  } else {
    console.warn('WARNING: game/ not found at', gameSrc);
  }

  // 3. Copy screenshots/ directory (sorted, recursive)
  const screenshotsSrc = join(REPO_ROOT, 'screenshots');
  const screenshotsDest = join(OUTPUT_DIR, 'screenshots');
  if (existsSync(screenshotsSrc)) {
    copyDirRecursive(screenshotsSrc, screenshotsDest);
    console.log('Copied screenshots/ → screenshots/');
  } else {
    mkdirSync(screenshotsDest, { recursive: true });
  }

  // 4. Build dossier with the required caps (per spec)
  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };

  // 5. Write dossier.json
  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, caps);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierBytes);
    console.log('Written: dossier.json (' + dossierBytes.length.toLocaleString() + ' bytes)');
  } catch (err) {
    console.error('ERROR: buildDossier failed:', err);
    process.exit(1);
  }

  // 6. Determinism summary
  console.log('Build complete. Output is deterministic: same input → same bytes.');
}

// Run
main();
