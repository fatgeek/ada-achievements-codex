import assert from 'node:assert/strict';
import {test} from 'node:test';

import { CATALOG, SYSADMIN, TESTRUN, apply, classify, earned, emptyProgress, emptySession, streak } from '../hooks/catalog.ts'

const fresh = () => ({ p: emptyProgress(), s: emptySession() })

test('there are 50 achievements with unique ids', async () => {
  assert.equal(CATALOG.length, 50)
  assert.equal(new Set(CATALOG.map(r => r.id)).size, 50)
})

test('sysadmin regex', async () => {
  assert.equal(SYSADMIN.test('sudo systemctl restart x'), true)
  assert.equal(SYSADMIN.test('cd /x && journalctl -u y'), true)
  assert.equal(SYSADMIN.test('ls -la'), false)
  assert.equal(SYSADMIN.test('echo pseudo'), false)
})

test('push and skill creation are counted', async () => {
  assert.equal(classify('Bash', { command: 'git push -u origin main' }).keys.includes('push'), true)
  assert.equal(classify('Write', { file_path: '/home/me/.claude/skills/x/SKILL.md' }).keys.includes('skillmade'), true)
  assert.equal(classify('Write', { file_path: '/a/skills.md' }).keys.includes('skillmade'), false)
})

test('generic detections', async () => {
  assert.deepEqual(classify('mcp__kie__generate_image', {}).keys, ['mcp', 'image', 'media'])
  assert.deepEqual(classify('mcp__x__speech_to_text', {}).keys, ['mcp'])
  assert.equal(classify('mcp__eleven__text_to_speech', {}).keys.includes('tts'), true)
  assert.equal(classify('Write', { file_path: '/r/CLAUDE.md' }).keys.includes('claudemd'), true)
  assert.equal(classify('Edit', { file_path: '/h/.claude/settings.json' }).keys.includes('settings'), true)
  assert.equal(classify('Write', { file_path: '/r/.claude/commands/ship.md' }).keys.includes('slashcmd'), true)
  assert.equal(classify('Bash', { command: 'git worktree add ../x' }).keys.includes('worktree'), true)
  assert.equal(classify('Bash', { command: 'npm run dev', run_in_background: true }).keys.includes('background'), true)
})

test('test runner regex', async () => {
  assert.equal(TESTRUN.test('npm test'), true)
  assert.equal(TESTRUN.test('cd a && pytest -q'), true)
  assert.equal(TESTRUN.test('cat latest.txt'), false)
})

test('ssh host is parsed', async () => {
  assert.equal(classify('Bash', { command: 'ssh admin@buildbox uptime' }).host, 'buildbox')
  assert.equal(classify('Bash', { command: 'ssh -o BatchMode=yes webbox ls' }).host, 'webbox')
  assert.equal(classify('Bash', { command: 'ls' }).host, undefined)
})

test('an unlock happens once', async () => {
  let x = apply(fresh(), classify('Edit', { file_path: '/a/b.ts' }))
  assert.deepEqual(earned(x), ['code'])
  x.p.unlocked.code = 'now'
  x = apply(x, classify('Edit', { file_path: '/a/c.ts' }))
  assert.deepEqual(earned(x), [])
})

test('the 100th Bash call unlocks Shell Collector', async () => {
  let x = fresh()
  for (let i = 0; i < 99; i++) x = apply(x, classify('Bash', { command: 'ls' }))
  assert.equal(earned(x).includes('bash100'), false)
  x = apply(x, classify('Bash', { command: 'ls' }))
  assert.equal(earned(x).includes('bash100'), true)
})

test('streaks cross month boundaries and stop at gaps', async () => {
  assert.equal(streak(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']), 4)
  assert.equal(streak(['2026-11-01', '2026-11-03', '2026-11-04']), 2)
  assert.equal(streak([]), 0)
})

test('completionist comes with the 49th', async () => {
  const x = fresh()
  for (const r of CATALOG) if (r.id !== 'completionist' && r.id !== 'code') x.p.unlocked[r.id] = 'x'
  assert.deepEqual(earned(apply(x, classify('Write', { file_path: '/q.md' }))), ['code', 'completionist'])
})
