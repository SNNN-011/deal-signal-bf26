import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = resolve(fileURLToPath(new URL('..', import.meta.url)));
const scratch = process.env.HERMES_SCRATCH_DIR || (process.platform === 'win32' ? 'D:/hermes/cache/scratch' : tmpdir());

test('build refuses incomplete browser evidence before leaving a partial output', () => {
  const work = mkdtempSync(join(scratch, 'bf26-package-test-'));
  const output = join(work, 'out');
  copyFileSync(join(source, 'main.ts'), join(work, 'main.ts'));
  cpSync(join(source, 'vendor'), join(work, 'vendor'), { recursive: true });
  mkdirSync(join(work, 'app'));
  writeFileSync(join(work, 'app/index.html'), '<!doctype html><title>Fixture</title>');
  const result = spawnSync(process.execPath, [join(work, 'main.ts')], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: output }, encoding: 'utf8', timeout: 5000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Supply 3 or 4 browser screenshots/);
  assert.equal(existsSync(output), false);
});
