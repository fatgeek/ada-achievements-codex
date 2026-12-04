import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync, copyFileSync, symlinkSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {openStore, handleEvent, readState} from './store.mjs';
import {resultStatus} from './events.mjs';
import {CATALOG} from '../hooks/catalog.ts';

const main = fileURLToPath(new URL('./main.mjs', import.meta.url));
const flags = ['--experimental-strip-types', '--disable-warning=ExperimentalWarning'];
const day = new Date('2026-12-03T12:00:00');
const temp = () => join(mkdtempSync(join(tmpdir(), 'ada-cli-test-')), 'progress.sqlite');
const start = (session = 'one', source = 'startup') => ({hook_event_name: 'SessionStart', session_id: session, source});
const tool = (name, input, response, id = 'tool-1', session = 'one') => ({hook_event_name: 'PostToolUse', session_id: session, tool_use_id: id, tool_name: name, tool_input: input, tool_response: response});
const patch = (id = 'edit-1', session = 'one', paths = ['hello.ts']) => tool('apply_patch', {command: '*** Begin Patch\n' + paths.map(path => `*** Add File: ${path}\n+hello`).join('\n') + '\n*** End Patch'}, 'Success. Updated the following files:\nA hello.ts', id, session);
const progress = db => readState(db, 'progress', {});
function run(command, database, input) {
  const result = spawnSync(process.execPath, [...flags, main, command, database], {input: input === undefined ? undefined : JSON.stringify(input), encoding: 'utf8'});
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('session, edit and trophy survive reopening; duplicate callbacks announce nothing', () => {
  const path = temp();
  let db = openStore(path);
  assert(handleEvent(db, start(), day).includes('hello'));
  assert.deepEqual(handleEvent(db, patch(), day), ['code']);
  assert.deepEqual(handleEvent(db, patch(), day), []);
  db.close();
  db = openStore(path);
  assert.equal(progress(db).counts.edit, 1);
  assert(progress(db).unlocked.hello && progress(db).unlocked.code);
  db.close();
  assert.match(run('trophies', path), /2\/50/);
  assert.match(run('trophies', path), /First Draft/);
});

test('Node preflight accepts the supported version boundary before loading the adapter', () => {
  const code = readFileSync(new URL('./check-node.cjs', import.meta.url), 'utf8');
  for (const [version, supported] of [['20.19.0', false], ['22.12.0', false], ['22.13.0', true], ['24.0.0', true]]) {
    const messages = [], process = {versions: {node: version}, exitCode: 0};
    runInNewContext(code, {process, console: {error: text => messages.push(text)}});
    assert.equal(process.exitCode, supported ? 0 : 1);
    assert.equal(messages.length, supported ? 0 : 1);
    if (!supported) assert.match(messages[0], /requires Node.js 22.13/);
  }
});

test('Linux launcher uses an explicit Node path with spaces and reports a missing runtime', {skip: process.platform === 'win32'}, () => {
  const directory = mkdtempSync(join(tmpdir(), 'ada node '));
  const node = join(directory, 'chosen node');
  symlinkSync(process.execPath, node);
  const launcher = fileURLToPath(new URL('../bin/ada', import.meta.url));
  const result = spawnSync(launcher, ['help'], {env: {...process.env, ADA_NODE: node}, encoding: 'utf8'});
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Ada Codex CLI/);
  const missing = spawnSync(launcher, ['help'], {env: {...process.env, ADA_NODE: join(directory, 'missing')}, encoding: 'utf8'});
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /requires Node.js 22.13/);
});

test('native JSON messages appear once; malformed events do not create a database', () => {
  const path = temp();
  assert.match(JSON.parse(run('hook', path, patch())).systemMessage, /First Draft/);
  assert.deepEqual(JSON.parse(run('hook', path, patch())), {});
  const missing = temp();
  for (const event of [{...patch(), session_id: ''}, start('future', 'future-source'),
    {...patch(), tool_use_id: ''}, {hook_event_name: 'SubagentStart', session_id: 's'},
    {hook_event_name: 'FutureEvent'}, null, []]) {
    assert.deepEqual(JSON.parse(run('hook', missing, event)), {});
  }
  assert(!existsSync(missing));
  const invalid = spawnSync(process.execPath, [...flags, main, 'hook', missing], {input: '{"private":"do-not-echo-this",', encoding: 'utf8'});
  assert(!invalid.stdout.includes('do-not-echo-this'));
  assert(!existsSync(missing));
});

test('shell completions count once regardless of exit status and never save command text', () => {
  const path = temp(), db = openStore(path);
  const command = 'pytest --api-key=private-value';
  for (const [id, response] of [['failed', {exit_code: 1}], ['passed', {exit_code: 0}], ['native', 'output']]) {
    handleEvent(db, tool('Bash', {command}, response, id), day);
    assert.deepEqual(handleEvent(db, tool('Bash', {command}, response, id), day), []);
  }
  handleEvent(db, tool('Bash', {command}, {deny: 'no'}, 'denied'), day);
  assert.equal(progress(db).counts.shell, 3);
  assert(!progress(db).unlocked.test && !progress(db).unlocked.comeback);
  db.close();
  assert(!readFileSync(path).includes(Buffer.from('private-value')));
});

test('pending and malformed shell results do not consume the completion id', () => {
  const db = openStore(temp()), input = {command: 'npm test'};
  for (const response of [{session_id: 123, output: 'still running'}, {}, null]) {
    assert.deepEqual(handleEvent(db, tool('Bash', input, response, 'same'), day), []);
    assert.equal(db.prepare('SELECT count(*) AS n FROM seen').get().n, 0);
  }
  handleEvent(db, tool('Bash', input, 'done', 'same'), day);
  assert.equal(progress(db).counts.shell, 1);
  db.close();
});

test('denied or transport-error callbacks cannot earn call-count badges', () => {
  const db = openStore(temp());
  for (const response of [{deny: 'refused'}, {isError: true}, {error: 'not started'}])
    assert.deepEqual(handleEvent(db, tool('Bash', {command: 'pwd'}, response), day), []);
  assert.equal(progress(db).counts?.shell, undefined);
  db.close();
});

test('supported output envelopes discriminate success and errors', () => {
  assert.equal(resultStatus({metadata: {exit_code: 0}}, 'apply_patch'), true);
  assert.equal(resultStatus({exitCode: 3}, 'Bash'), false);
  assert.equal(resultStatus('Process exited with code 0\nOutput: ok', 'Bash'), null);
  assert.equal(resultStatus('Process exited with code 2', 'Bash'), null);
  assert.equal(resultStatus({isError: true, content: []}, 'mcp__test__tool'), false);
  assert.equal(resultStatus({success: false}, 'mcp__test__tool'), false);
  assert.equal(resultStatus({content: [{type: 'text', text: 'ok'}]}, 'mcp__test__tool'), true);
});

test('native Bash stdout counts completed calls without inferring exit status', () => {
  const db = openStore(temp()), input = {command: 'npm test'};
  for (const [i, output] of ['', 'shell-probe', '# pass 1\n# fail 0', 'Exit code: 0', 'Process exited with code 0'].entries()) {
    assert.equal(resultStatus(output, 'Bash'), null);
    handleEvent(db, tool('Bash', input, output, `raw-${i}`), day);
  }
  assert.equal(progress(db).counts.shell, 5);
  assert.equal(progress(db).counts.test, undefined);
  assert.equal(db.prepare('SELECT count(*) AS n FROM seen').get().n, 5);
  db.close();
});

test('a multi-file patch counts files and extensions but only one tool; Codex paths map to existing IDs', () => {
  for (const newline of ['\n', '\r\n']) {
    const db = openStore(temp());
    const event = patch('many', 'one', ['AGENTS.md', '.codex/config.toml', 'x.ts', 'x.py', 'x.js']);
    event.tool_input.command = event.tool_input.command.replaceAll('\n', newline);
    const ids = handleEvent(db, event, day);
    assert(ids.includes('claudemd') && ids.includes('settings') && ids.includes('polyglot'));
    assert.equal(progress(db).counts.edit, 5);
    assert.equal(readState(db, 'session:one', {}).tools, 1);
    assert.equal(progress(db).exts.length, 5);
    db.close();
  }
});

test('resume and compaction preserve the session and do not inflate the session count', () => {
  const db = openStore(temp());
  handleEvent(db, start(), day);
  handleEvent(db, patch(), day);
  assert(handleEvent(db, start('one', 'resume'), day).includes('fork'));
  assert.deepEqual(handleEvent(db, start('one', 'resume'), day), []);
  assert.deepEqual(handleEvent(db, start('one', 'compact'), day), []);
  assert.equal(progress(db).counts.session, 1);
  assert.equal(readState(db, 'session:one', {}).tools, 1);
  db.close();
});

test('idle session metadata expires after 90 days while resumed ledgers and awards survive', () => {
  const db = openStore(temp());
  const at = days => new Date(day.getTime() + days * 86400000);
  handleEvent(db, patch('old-edit', 'stale'), at(0));
  handleEvent(db, patch('kept-edit', 'resumed'), at(0));
  const original = progress(db).unlocked.code;
  handleEvent(db, start('resumed', 'resume'), at(89));
  handleEvent(db, start('other'), at(91));
  assert.equal(readState(db, 'session:stale', null), null);
  assert.equal(db.prepare('SELECT count(*) AS n FROM seen WHERE session=?').get('stale').n, 0);
  assert(readState(db, 'session:resumed', null));
  assert.deepEqual(handleEvent(db, patch('kept-edit', 'resumed'), at(92)), []);
  assert.equal(progress(db).counts.edit, 2);
  assert.equal(progress(db).unlocked.code, original);
  db.close();
});

test('existing databases gain activity tracking without losing saved counts or deduplication', () => {
  const path = temp();
  let db = openStore(path);
  handleEvent(db, patch('legacy-edit', 'legacy'), day);
  const original = progress(db).unlocked.code;
  db.exec('DROP TABLE sessions');
  db.close();
  db = openStore(path);
  assert(db.prepare('SELECT last_seen FROM sessions WHERE session=?').get('legacy').last_seen >= Date.now() - 10000);
  assert.deepEqual(handleEvent(db, patch('legacy-edit', 'legacy')), []);
  assert.equal(progress(db).counts.edit, 1);
  assert.equal(progress(db).unlocked.code, original);
  db.close();
});

test('Codex plugin, prompt and worktree paths map from relative patch paths', () => {
  const db = openStore(temp());
  const ids = handleEvent(db, patch('codex-paths', 'one', ['.codex/plugins/demo/mcp.json', '.codex/prompts/ship.md', '.codex/worktrees/fix/x.ts']), day);
  assert(ids.includes('mod') && ids.includes('slashcmd') && ids.includes('worktree'));
  assert(!ids.includes('memory'));
  db.close();
});

test('work after midnight extends the streak and separate chats retain both sets of counts', () => {
  const db = openStore(temp());
  handleEvent(db, start(), day);
  handleEvent(db, patch('two', 'two'), new Date('2026-12-04T12:00:00'));
  assert.deepEqual(progress(db).days, ['2026-12-03', '2026-12-04']);
  assert.equal(progress(db).counts.session, 1);
  assert.equal(progress(db).counts.edit, 1);
  db.close();
});

test('a launched subagent counts once even when its tool completion arrives too', () => {
  const db = openStore(temp());
  const event = {hook_event_name: 'SubagentStart', session_id: 'one', agent_id: 'child'};
  assert(handleEvent(db, event, day).includes('agent'));
  assert.deepEqual(handleEvent(db, event, day), []);
  handleEvent(db, tool('spawn_agent', {}, {agent_id: 'child'}, 'spawn'), day);
  assert.equal(progress(db).counts.agent, 1);
  assert.equal(readState(db, 'session:one', {}).agents, 1);
  db.close();
});

test('a corrupted saved value is not overwritten or replaced by empty progress', () => {
  const db = openStore(temp());
  db.prepare('INSERT INTO state VALUES (?,?)').run('progress', '{not-json');
  assert.throws(() => handleEvent(db, patch(), day));
  assert.equal(db.prepare('SELECT value FROM state WHERE key=?').get('progress').value, '{not-json');
  assert.equal(db.prepare('SELECT count(*) AS n FROM seen').get().n, 0);
  db.close();
});

test('parallel hook processes preserve every edit and announce First Draft once', async () => {
  const path = temp();
  openStore(path).close();
  const runChild = i => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...flags, main, 'hook', path], {stdio: ['pipe', 'pipe', 'pipe']});
    let out = '', err = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { err += chunk; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(JSON.parse(out)) : reject(new Error(err)));
    child.stdin.end(JSON.stringify(patch(`edit-${i}`, `chat-${i}`)));
  });
  const results = await Promise.all(Array.from({length: 12}, (_, i) => runChild(i)));
  assert.equal(results.filter(result => result.systemMessage?.includes('First Draft')).length, 1);
  assert(!results.some(result => result.systemMessage?.includes('could not save')));
  const db = openStore(path);
  assert.equal(progress(db).counts.edit, 12);
  db.close();
});

test('the shared catalog and approved custom badge outputs cover the same 50 IDs', () => {
  const manifest = JSON.parse(readFileSync(new URL('../art/paper-automata/badge-checks.json', import.meta.url), 'utf8'));
  assert.equal(CATALOG.length, 50);
  for (const row of CATALOG) {
    for (const style of ['aura', 'ring']) {
      const entry = manifest.find(file => file.file.endsWith(`/${style}/${row.id}.png`));
      assert(entry, `${style}/${row.id}`);
      const bytes = readFileSync(new URL('../' + entry.file, import.meta.url));
      assert.equal(bytes.length, entry.bytes);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256);
    }
  }
  assert.equal(manifest.length, 100);
});

test('Codex compatibility packaging selects CLI hooks and existing badge assets', () => {
  const root = new URL('../', import.meta.url);
  const codex = JSON.parse(readFileSync(new URL('.codex-plugin/plugin.json', root), 'utf8'));
  const marketplace = JSON.parse(readFileSync(new URL('.agents/plugins/marketplace.json', root), 'utf8'));
  assert.equal(marketplace.plugins[0].name, codex.name);
  assert(!existsSync(new URL('plugin.json', root)));
  for (const path of ['.claude-plugin/plugin.json', '.claude-plugin/marketplace.json', 'hooks/hooks.json', 'hooks/register.tsx']) {
    assert(!existsSync(new URL(path, root)), 'Unexpected Claude entrypoint: ' + path);
  }
  const hooks = JSON.parse(readFileSync(new URL(codex.hooks, root), 'utf8'));
  assert.deepEqual(Object.keys(hooks.hooks).sort(), ['PostToolUse', 'SessionStart', 'SubagentStart']);
  for (const groups of Object.values(hooks.hooks)) {
    const hook = groups[0].hooks[0];
    assert.equal(hook.commandWindows, '"%PLUGIN_ROOT%\\bin\\ada.cmd" hook');
    assert.equal(hook.command, '"${PLUGIN_ROOT}/bin/ada" hook');
  }
  assert(existsSync(new URL(codex.interface.logo, root)));
});

test('an existing non-SQLite file survives a failed hook', () => {
  const path = temp();
  writeFileSync(path, 'existing data');
  const output = JSON.parse(run('hook', path, patch()));
  assert.match(output.systemMessage, /could not save/);
  assert.equal(readFileSync(path, 'utf8'), 'existing data');
});

test('prepare preserves edits and progress and refuses to replace a modified hook file', () => {
  const root = mkdtempSync(join(tmpdir(), 'ada-prepare-test-'));
  mkdirSync(join(root, 'cli'));
  mkdirSync(join(root, 'hooks'));
  for (const file of ['main.mjs', 'store.mjs', 'events.mjs']) copyFileSync(new URL(file, import.meta.url), join(root, 'cli', file));
  copyFileSync(new URL('../hooks/catalog.ts', import.meta.url), join(root, 'hooks/catalog.ts'));
  const prepare = () => spawnSync(process.execPath, [...flags, join(root, 'cli/main.mjs'), 'prepare'], {encoding: 'utf8'});
  const result = prepare();
  assert.equal(result.status, 0, result.stderr);
  const workspace = join(root, 'art/cli-smoke');
  if (process.platform === 'win32') {
    const {hooks} = JSON.parse(readFileSync(join(workspace, '.codex/hooks.json'), 'utf8'));
    for (const groups of Object.values(hooks)) {
      const launcher = join(root, 'bin/ada.cmd');
      const database = join(workspace, 'progress.sqlite');
      assert.equal(groups[0].hooks[0].commandWindows, '"' + launcher + '" hook "' + database + '"');
    }
  }
  writeFileSync(join(workspace, 'sample.txt'), 'my edit\n');
  writeFileSync(join(workspace, 'progress.sqlite'), 'preserve me');
  assert.equal(prepare().status, 0);
  assert.equal(readFileSync(join(workspace, 'sample.txt'), 'utf8'), 'my edit\n');
  assert.equal(readFileSync(join(workspace, 'progress.sqlite'), 'utf8'), 'preserve me');
  const hooks = join(workspace, '.codex/hooks.json');
  writeFileSync(hooks, '{"my_custom_hook":true}');
  assert.equal(prepare().status, 1);
  assert.equal(readFileSync(hooks, 'utf8'), '{"my_custom_hook":true}');
});

test('native plan, question and MCP completions earn only observable milestones', () => {
  const db = openStore(temp());
  assert(handleEvent(db, tool('update_plan', {}, 'ok', 'plan'), day).includes('plan'));
  assert(handleEvent(db, tool('request_user_input', {}, {answers: {}}, 'ask'), day).includes('ask'));
  assert(handleEvent(db, tool('mcp__kie__generate_image', {}, {content: []}, 'image'), day).includes('mcp'));
  assert.deepEqual(handleEvent(db, tool('mcp__kie__generate_video', {}, {isError: true}, 'video'), day), []);
  assert.equal(progress(db).counts.mcp, 1);
  assert.equal(progress(db).counts.media, undefined);
  db.close();
});
