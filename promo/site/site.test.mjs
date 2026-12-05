import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, existsSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CATALOG, CONFIG, POINTS} from './config.js';
import {THEME} from './theme.js';

const root = fileURLToPath(new URL('../', import.meta.url));
test('site catalog matches the installed adapter presentation and approved badge set', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ada-site-'));
  try {
    const trophies = JSON.parse(execFileSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning',
      join(root, '../cli/main.mjs'), 'trophies', join(dir, 'missing.sqlite'), '--json'], {encoding: 'utf8'}));
    assert.equal(CATALOG.length, 50);
    for (const row of CATALOG) {
      const runtime = trophies.achievements.find(a => a.id === row.id);
      assert.deepEqual([row.title, row.blurb, POINTS[row.tier]], [runtime.title, runtime.blurb, runtime.points]);
      for (const style of CONFIG.badgeStyles) assert(existsSync(join(root, CONFIG.badgeSrc, style, row.id + '.png')));
    }
    for (const id of CONFIG.heroIds) assert(CATALOG.some(a => a.id === id));
    assert.equal(THEME.accent, '#4F6BFF');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('built page has complete local assets and labels the companion accurately', () => {
  const out = join(root, 'out/site');
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  assert(!html.includes('{{'));
  assert(html.includes('separate companion'));
  assert(html.includes('All 50 badges can be earned.'));
  assert(html.includes('they do not certify success'));
  assert(html.includes('codex plugin marketplace add fatgeek/ada-achievements-codex'));
  assert(html.includes('codex plugin add ada-achievements-codex@ada-local'));
  for (const family of ['bangers', 'bowlbyone', 'worksans', 'jetbrainsmono']) {
    assert(readFileSync(join(out, 'fonts', family + '-OFL.txt'), 'utf8').includes('SIL OPEN FONT LICENSE Version 1.1'));
  }
  for (const [, ref] of html.matchAll(/(?:src|href|poster)="([^"#]+)"/g)) {
    if (/^(https?:|data:)/.test(ref)) continue;
    assert(existsSync(join(out, ref)), 'Missing page asset: ' + ref);
  }
});
