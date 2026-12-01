import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/qa-plan.mjs', import.meta.url));

test('routes changed files to specialists and limits the context sent to each', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'disparity-qa-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', args, { cwd });
  const write = (path: string, content: string) => {
    const file = join(cwd, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };
  const plan = (...args: string[]) => execFileSync(process.execPath, [script, '--base', 'HEAD', ...args], { cwd });

  git('init', '--quiet');
  write('src/lib/locales.ts', 'export const original = "en";\n');
  write('src/lib/messages/translations.json', '{}\n');
  write('src/lib/translate.ts', 'export const original = "en";\n');
  git('add', '.');
  git('-c', 'user.name=QA', '-c', 'user.email=qa@example.org', 'commit', '--quiet', '--no-gpg-sign', '-m', 'QA baseline');
  assert.deepEqual(JSON.parse(plan().toString()).reviews, []);
  assert.equal(JSON.parse(plan('--all').toString()).reviews.length, 4);

  write('src/lib/locales.ts', 'export const updated = "fr";\n');
  write('src/lib/messages/translations.json', '{"sample":"dictionary content"}\n');
  write('src/lib/translate.ts', `export const largeChange = "${'à'.repeat(15_000)}";\n`);
  write('data/wealth/snapshots.json', '{}\n');
  const { reviews } = JSON.parse(plan().toString());
  assert.deepEqual(reviews.map(({ area }: { area: string }) => area), ['translations', 'calculations', 'sources']);
  assert.deepEqual(reviews[1].paths, ['data/wealth/snapshots.json']);

  const context = plan('--area', 'translations', '--brief');
  const brief = JSON.parse(context.toString());
  assert.ok(context.length <= brief.inputBytes);
  assert.equal(brief.patches.length, 1);
  assert.match(brief.patches[0].patch, /updated/);
  assert.deepEqual(brief.pathsWithoutPatch, ['src/lib/messages/translations.json', 'src/lib/translate.ts']);
});
