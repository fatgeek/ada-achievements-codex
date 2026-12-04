import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CATALOG} from '../hooks/catalog.ts';
import {openStore, handleEvent, readState} from './store.mjs';

test('all 50 badges are reachable from native hook envelopes without seeding progress', () => {
  const db = openStore(':memory:');
  let serial = 0;
  const when = new Date(2026, 0, 1, 12);
  const send = event => handleEvent(db, {session_id: 'project', ...event}, when);
  const tool = (name, input, response) => send({hook_event_name: 'PostToolUse',
    tool_use_id: `call-${++serial}`, tool_name: name, tool_input: input, tool_response: response});
  const patch = paths => tool('apply_patch', {command: '*** Begin Patch\n' +
    paths.map(path => `*** Update File: ${path}\n@@\n-old\n+new`).join('\n') + '\n*** End Patch'},
  'Success. Updated the following files:\n' + paths.map(path => `M ${path}`).join('\n'));
  try {
    send({hook_event_name: 'SessionStart', source: 'startup'});
    patch(['AGENTS.md', '.codex/config.toml', '.codex/prompts/review.md', '.codex/worktrees/fix/src.ts',
      '.agents/skills/review/SKILL.md', '.codex/plugins/local/plugin.json', '.env.example',
      'index.html', 'style.css', 'main.js', 'data.json', 'README.md', 'requests.http',
      'LICENSE', 'CHANGELOG.md', 'package.json', 'build.ps1', 'NOTES.md', 'transcript.md',
      'icon.svg', 'captions.vtt', '.github/workflows/ci.yml', 'src/main.test.ts', 'Dockerfile']);
    for (let i = 0; i < 500; i++) patch(['main.ts']);
    for (let i = 0; i < 100; i++) patch(['index.html']);
    for (let i = 0; i < 50; i++) patch(['README.md', 'CHANGELOG.md']);
    // Native Bash supplies plain output, not an exit code. These are call-count awards.
    for (let i = 0; i < 1000; i++) tool('Bash', {command: 'pwd'}, '/project\n');
    for (let i = 0; i < 5; i++) send({hook_event_name: 'SubagentStart', agent_id: `child-${i}`});
    tool('update_plan', {plan: [{step: 'Review changes', status: 'completed'}]}, 'Plan updated');
    tool('request_user_input', {questions: []}, {answers: {}});
    tool('mcp__filesystem__read_file', {path: 'README.md'}, {content: [{type: 'text', text: 'readme'}]});
    assert(readState(db, 'progress', {}).unlocked.fullstackfiles);
    assert(!readState(db, 'progress', {}).unlocked.completionist);
    // Move the clock, not the saved state: each day still goes through the real session handler.
    for (let i = 0; i < 100; i++) {
      when.setTime(new Date(2026, 0, 1 + i, i === 0 ? 1 : i === 1 ? 5 : 12).getTime());
      send({hook_event_name: 'SessionStart', session_id: `day-${i}`, source: 'startup'});
      if (i < 10) send({hook_event_name: 'SessionStart', session_id: `day-${i}`, source: 'resume'});
    }
    const p = readState(db, 'progress', {});
    assert.deepEqual(CATALOG.filter(row => !p.unlocked[row.id]).map(row => row.id), []);
    assert.equal(Object.keys(p.unlocked).length, 50);
    assert(p.unlocked.completionist);
  } finally { db.close(); }
});

test('upgrade preserves existing unlocks and counters without granting replacements for retired IDs', () => {
  const db = openStore(':memory:');
  try {
    const old = {counts: {edit: 499, bash: 100}, hosts: ['old-host'], exts: ['ts'], days: [],
      unlocked: {code: '2026-01-01T12:00:00.000Z', bash100: '2026-01-02T12:00:00.000Z', artifact: 'legacy'}};
    db.prepare('INSERT INTO state VALUES (?,?)').run('progress', JSON.stringify(old));
    handleEvent(db, {hook_event_name: 'PostToolUse', session_id: 'upgrade', tool_use_id: 'new',
      tool_name: 'apply_patch', tool_input: {command: '*** Begin Patch\n*** Update File: a.ts\n@@\n-a\n+b\n*** End Patch'},
      tool_response: 'Success. Updated the following files:\nM a.ts'}, new Date(2026, 0, 3, 12));
    const p = readState(db, 'progress', {});
    assert.equal(p.unlocked.code, old.unlocked.code);
    assert.equal(p.unlocked.bash100, old.unlocked.bash100);
    assert.equal(p.unlocked.artifact, 'legacy');
    assert.equal(p.counts.edit, 500);
    assert.equal(p.counts.bash, 100);
    assert.equal(p.counts.shell, 100);
    assert(p.unlocked.edit500);
    assert(!p.unlocked.showcase && !p.unlocked.completionist);
  } finally { db.close(); }
});
