/**
 * Gobble Break: Great Turkey Escape — make.fun entry packaging entrypoint (Node 22 stdlib only).
 * Copies game/ and screenshots/ into MAKEFUN_OUTPUT_DIR (or /output inside the grader sandbox)
 * and builds the canonical dossier.json using the vendored makefun-game library.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function copyDirectoryClean(src: string, dest: string): void {
  if (existsSync(dest)) {
    rmSync(dest, { recursive: true, force: true });
  }
  mkdirSync(dest, { recursive: true });
  if (existsSync(src)) {
    cpSync(src, dest, { recursive: true });
  }
}

function packageEntry(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  copyDirectoryClean(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));
  copyDirectoryClean(join(REPO_ROOT, 'screenshots'), join(OUTPUT_DIR, 'screenshots'));

  const dossierPayload = buildDossier(OUTPUT_DIR, DOSSIER_LIMITS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierPayload);
}

packageEntry();
