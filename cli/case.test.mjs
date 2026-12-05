import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync, readFileSync, writeFileSync, existsSync, statSync, symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openStore, handleEvent} from './store.mjs';
import {writeCase} from './case.mjs';

const main = fileURLToPath(new URL('./main.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath,
  ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', main, ...args], {encoding: 'utf8'});
const fixture = () => {
  const dir = mkdtempSync(join(tmpdir(), 'ada-case-'));
  return {dir, database: join(dir, 'private-progress.sqlite'), output: join(dir, 'my trophy case.html')};
};
function earn(database, edit = false) {
  const db = openStore(database);
  try {
    handleEvent(db, {hook_event_name: 'SessionStart', session_id: 'private-session-never-export', source: 'startup'}, new Date('2026-12-02T12:00:00'));
    if (edit) handleEvent(db, {hook_event_name: 'PostToolUse', session_id: 'private-session-never-export',
      tool_use_id: 'private-edit-never-export', tool_name: 'apply_patch',
      tool_input: {command: '*** Begin Patch\n*** Add File: private-file-never-export.ts\n+hello\n*** End Patch'},
      tool_response: 'Success. Updated the following files:\nA private-file-never-export.ts'}, new Date('2026-12-02T12:01:00'));
  } finally { db.close(); }
}

test('case exports earned progress offline without changing the database or including private tracking', () => {
  const {database, output} = fixture(); earn(database, true);
  const before = readFileSync(database);
  const result = run('case', database, '--output', output, '--no-open');
  assert.equal(result.status, 0, result.stderr);
  const html = readFileSync(output, 'utf8');
  assert(html.includes('Hello, World') && html.includes('First Draft'));
  assert(!html.includes('Completionist'));
  assert(html.includes('data:image/png;base64,') && html.includes('data:font/woff2;base64,'));
  assert(html.includes('SIL OPEN FONT LICENSE'));
  for (const secret of [database, 'private-session-never-export', 'private-edit-never-export', 'private-file-never-export']) assert(!html.includes(secret));
  assert.deepEqual(readFileSync(database), before);
  if (process.platform !== 'win32') assert.equal(statSync(output).mode & 0o777, 0o600);
  const json = run('trophies', database, '--json'); assert.equal(json.status, 0, json.stderr);
  assert.equal(JSON.parse(json.stdout).unlocked, 2);
  const text = run('trophies', database); assert.equal(text.status, 0, text.stderr);
  assert.match(text.stdout, /Open your visual trophy case/); assert(text.stdout.includes(database));
});

test('a missing database exports an empty case without creating progress; regenerating reflects new unlocks', () => {
  const {database, output} = fixture();
  let result = run('case', '--output', output, '--no-open', database);
  assert.equal(result.status, 0, result.stderr); assert(!existsSync(database));
  assert(!readFileSync(output, 'utf8').includes('First Draft'));
  earn(database, true);
  result = run('case', database, '--no-open', '--output', output);
  assert.equal(result.status, 0, result.stderr); assert(readFileSync(output, 'utf8').includes('First Draft'));
});

test('case refuses unrelated files, symbolic links and database destinations', () => {
  const {dir, database, output} = fixture(); earn(database);
  writeFileSync(output, '<p>my existing page</p>');
  let result = run('case', database, '--output', output, '--no-open');
  assert.equal(result.status, 1); assert.match(result.stderr, /unrelated file/);
  assert.equal(readFileSync(output, 'utf8'), '<p>my existing page</p>');
  const before = readFileSync(database);
  result = run('case', database, '--output', database, '--no-open');
  assert.equal(result.status, 1); assert.deepEqual(readFileSync(database), before);
  if (process.platform !== 'win32') {
    const link = join(dir, 'link.html'); symlinkSync(output, link);
    result = run('case', database, '--output', link, '--no-open');
    assert.equal(result.status, 1); assert.equal(readFileSync(output, 'utf8'), '<p>my existing page</p>');
  }
});

test('corrupt progress and invalid options leave existing exports intact', () => {
  const {database, output} = fixture(); earn(database);
  const good = run('case', database, '--output', output, '--no-open'); assert.equal(good.status, 0, good.stderr);
  const before = readFileSync(output);
  const db = openStore(database); db.prepare('UPDATE state SET value=? WHERE key=?').run('{broken', 'progress'); db.close();
  for (const args of [[], ['--unknown'], [database]]) {
    const result = run('case', database, '--output', output, '--no-open', ...args);
    assert.equal(result.status, 1); assert.deepEqual(readFileSync(output), before);
  }
});


test('headless Linux saves the case and explains how to view it without launching a browser', {skip: process.platform !== 'linux'}, () => {
  const {database, output} = fixture();
  const result = spawnSync(process.execPath,
    ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', main, 'case', database, '--output', output],
    {encoding: 'utf8', env: {...process.env, DISPLAY: '', WAYLAND_DISPLAY: ''}});
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /No desktop browser/); assert(existsSync(output)); assert(!existsSync(database));
});


test('missing art preserves earned text and does not prevent an export', () => {
  const {output} = fixture();
  writeCase({achievements: [
    {id: 'absent-earned-art', title: 'Earned without art', blurb: 'Still earned.', tier: 'Bronze', points: 10, unlockedAt: '2026-12-02T12:00:00Z'},
    {id: 'absent-locked-art', title: 'Keep hidden', blurb: 'Keep secret.', tier: 'Gold', points: 50, unlockedAt: null},
  ]}, output);
  const html = readFileSync(output, 'utf8');
  assert(html.includes('Earned without art')); assert(!html.includes('Keep hidden') && !html.includes('Keep secret.'));
});
