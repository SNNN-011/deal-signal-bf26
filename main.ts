import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const target = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const app = join(root, 'app');
const evidence = join(root, 'screenshots');

function nested(parent: string, child: string): boolean {
  const delta = relative(parent, child);
  return delta === '' || (!isAbsolute(delta) && delta !== '..' && !delta.startsWith('..' + sep));
}

function packageEntry(): void {
  if ([app, evidence].some(dir => nested(dir, target) || nested(target, dir))) {
    throw new Error('Choose an output directory separate from application and screenshot inputs.');
  }
  if (!statSync(join(app, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Missing app/index.html.');
  }
  let screenshots;
  try { screenshots = readdirSync(evidence, { withFileTypes: true }); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    screenshots = [];
  }
  const images = screenshots.filter(item => !item.name.startsWith('.'));
  if (images.length < 3 || images.length > 4 || !images.every(item =>
    item.isFile() && /^[A-Za-z0-9_][A-Za-z0-9._-]{0,122}\.(?:png|jpe?g)$/i.test(item.name))) {
    throw new Error('Supply 3 or 4 browser screenshots in screenshots/.');
  }
  mkdirSync(target, { recursive: true });
  cpSync(app, join(target, 'app'), { recursive: true });
  cpSync(evidence, join(target, 'screenshots'), { recursive: true });
  const dossier = buildDossier(target, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(target, 'dossier.json'), dossier);
}

try { packageEntry(); }
catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
