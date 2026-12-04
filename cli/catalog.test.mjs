import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CATALOG, apply, classify, earned, emptyProgress, emptySession, streak} from '../hooks/catalog.ts';

const fresh = () => ({p: emptyProgress(), s: emptySession()});

test('50 unique Codex achievements retain the four tier sizes', () => {
  assert.equal(CATALOG.length, 50);
  assert.equal(new Set(CATALOG.map(r => r.id)).size, 50);
  assert.deepEqual(['Bronze', 'Silver', 'Gold', 'Legendary'].map(t => CATALOG.filter(r => r.tier === t).length), [28, 13, 7, 2]);
});

test('successful patch paths classify Codex files and useful source formats', () => {
  for (const [path, key] of [
    ['AGENTS.md', 'claudemd'], ['C:\\repo\\.codex\\config.toml', 'settings'],
    ['.agents/skills/build/SKILL.md', 'skillmade'], ['.codex/plugins/demo/mcp.json', 'mod'],
    ['.codex/prompts/ship.md', 'slashcmd'], ['.codex/worktrees/fix/a.ts', 'worktree'],
    ['.github/workflows/ci.yml', 'automation'], ['src/ui.spec.ts', 'testwriter'],
    ['tests/check.py', 'testwriter'], ['Dockerfile.dev', 'container'], ['compose.yaml', 'container'],
    ['.env.example', 'envexample'], ['package.json', 'package'], ['Cargo.toml', 'package'],
    ['LICENSE', 'license'], ['LICENCE.md', 'license'], ['CHANGELOG.md', 'changelog'],
    ['NOTES.md', 'notes'], ['transcript.md', 'transcript'], ['captions.vtt', 'captions'],
    ['requests.http', 'http'], ['build.ps1', 'script'], ['icon.svg', 'svg'], ['page.html', 'html'],
  ]) assert(classify('Edit', {file_path: path}).keys.includes(key), path);
  assert(!classify('Edit', {file_path: 'contest.ts'}).keys.includes('testwriter'));
  assert(!classify('Edit', {file_path: 'compose-notes.md'}).keys.includes('container'));
  assert(!classify('Edit', {file_path: '.env'}).keys.includes('envexample'));
});

test('a command callback counts the call without claiming any command succeeded', () => {
  assert.deepEqual(classify('Bash', {command: 'git push && npm test'}).keys, ['shell']);
  assert.deepEqual(classify('mcp__kie__generate_image', {}).keys, ['mcp']);
});

test('an unlock happens once and the 100th shell completion earns Shell Collector', () => {
  let x = apply(fresh(), classify('Edit', {file_path: '/a/b.ts'}));
  assert.deepEqual(earned(x), ['code']);
  x.p.unlocked.code = 'now';
  x = apply(x, classify('Edit', {file_path: '/a/c.ts'}));
  assert.deepEqual(earned(x), []);
  x = fresh();
  for (let i = 0; i < 99; i++) x = apply(x, classify('Bash', {}));
  assert(!earned(x).includes('bash100'));
  x = apply(x, classify('Bash', {}));
  assert(earned(x).includes('bash100'));
});

test('streaks cross month boundaries and stop at gaps', () => {
  assert.equal(streak(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']), 4);
  assert.equal(streak(['2026-11-01', '2026-11-03', '2026-11-04']), 2);
  assert.equal(streak([]), 0);
});

test('retired unlock IDs cannot stand in for current badges in Completionist', () => {
  const x = fresh();
  for (let i = 0; i < 100; i++) x.p.unlocked['retired-' + i] = 'x';
  assert(!earned(x).includes('completionist'));
  for (const r of CATALOG) if (!['completionist', 'code'].includes(r.id)) x.p.unlocked[r.id] = 'x';
  assert.deepEqual(earned(apply(x, classify('Edit', {file_path: '/q.txt'}))), ['code', 'completionist']);
});
