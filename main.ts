import { copyFileSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const entry = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const screenshots = join(entry, 'screenshots');
const images = readdirSync(screenshots, { withFileTypes: true }).filter((item) => !item.name.startsWith('.'));
if (images.length < 3 || images.length > 4 || images.some((item) => !item.isFile() || !/\.(?:png|jpe?g)$/i.test(item.name))) {
  throw new Error('screenshots/ must contain three or four browser captures in PNG or JPEG format.');
}

function copyPlainTree(source: string, destination: string): void {
  mkdirSync(destination, { recursive: true });
  const names = readdirSync(source).sort();
  for (const name of names) {
    const from = join(source, name);
    const to = join(destination, name);
    const info = lstatSync(from);
    if (info.isDirectory()) copyPlainTree(from, to);
    else if (info.isFile()) copyFileSync(from, to);
    else throw new Error(`Unsupported entry file: ${from}`);
  }
}

copyPlainTree(join(entry, 'game'), join(output, 'game'));
copyPlainTree(screenshots, join(output, 'screenshots'));

const dossier = buildDossier(output, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
});
if (dossier.byteLength > 1_572_864) throw new Error('Dossier exceeds the contest cap of 1.5 MiB.');
writeFileSync(join(output, 'dossier.json'), dossier);
