import {readFileSync, mkdirSync, writeFileSync, existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {CATALOG, POINTS, TIER_COLOR, emptyProgress} from '../hooks/catalog.ts';
import {openStore, readState, handleEvent} from './store.mjs';
import {validateEvent} from './events.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const windows = process.platform === 'win32';
const launcher = join(root, windows ? 'bin/ada.cmd' : 'bin/ada');
const [command = 'help', ...args] = process.argv.slice(2);
const defaultDatabase = join(homedir(), '.local/share/ada-achievements-codex/progress.sqlite');
const database = command === 'case' ? undefined : resolve(args.find(arg => arg !== '--json') ?? defaultDatabase);
const rows = CATALOG;
const notice = ids => ids.map(id => {
  const row = rows.find(row => row.id === id);
  return `★ ACHIEVEMENT UNLOCKED · ${row.tier} · ${row.title} — ${row.blurb} (+${POINTS[row.tier]})`;
}).join('\n');
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;

function readTrophies(path) {
  let progress = emptyProgress();
  if (existsSync(path)) {
    const db = openStore(path, {readOnly: true});
    try { progress = readState(db, 'progress', progress); } finally { db.close(); }
  }
  const achievements = rows.map(({test, ...row}) => ({...row, unlockedAt: progress.unlocked[row.id] ?? null,
    points: POINTS[row.tier], tierColor: TIER_COLOR[row.tier],
    badges: Object.fromEntries(['aura', 'ring'].map(style => [style, join(root, 'art/paper-automata/badges', style, `${row.id}.png`)]))}));
  const earned = achievements.filter(row => row.unlockedAt);
  return {database: path, unlocked: earned.length, total: rows.length,
    points: earned.reduce((sum, row) => sum + row.points, 0), progress, achievements};
}

try {
  if (command === 'hook') {
    const input = readFileSync(0, 'utf8');
    if (input.length > 2_000_000) throw new Error('Hook input exceeds 2 MB');
    let event;
    try { event = JSON.parse(input); } catch { throw new Error('Invalid hook JSON'); }
    if (!validateEvent(event)) console.log('{}');
    else {
      const db = openStore(database);
      try {
        const ids = handleEvent(db, event);
        console.log(JSON.stringify(ids.length ? {systemMessage: notice(ids)} : {}));
      } finally { db.close(); }
    }
  } else if (command === 'trophies') {
    const snapshot = readTrophies(database);
    const {progress: p, unlocked, points} = snapshot;
    if (args.includes('--json')) {
      console.log(JSON.stringify(snapshot, null, 2));
    } else {
      const blue = process.stdout.isTTY && !process.env.NO_COLOR;
      const color = text => blue ? `\x1b[38;2;79;107;255m${text}\x1b[0m` : text;
      console.log(color(`Ada's Achievements · ${unlocked}/${rows.length} · ${points} pts`));
      for (const tier of ['Bronze', 'Silver', 'Gold', 'Legendary']) {
        console.log(`\n${tier}`);
        for (const row of rows.filter(row => row.tier === tier)) {
          console.log(p.unlocked[row.id] ? color(`  ★ ${row.title} — ${row.blurb}`) : `  · ???`);
        }
      }
      const invocation = windows ? "& '" + launcher.replaceAll("'", "''") + "'" : quote(launcher);
      const selected = windows ? "'" + database.replaceAll("'", "''") + "'" : quote(database);
      console.log(`\nOpen your visual trophy case:\n  ${invocation} case ${selected}`);
    }
  } else if (command === 'case') {
    const {values, positionals} = parseArgs({args, allowPositionals: true,
      options: {output: {type: 'string'}, 'no-open': {type: 'boolean'}}});
    if (positionals.length > 1) throw new Error('Use ada case [database] [--output file.html] [--no-open]');
    const {writeCase, openCase} = await import('./case.mjs');
    const output = writeCase(readTrophies(resolve(positionals[0] ?? defaultDatabase)), values.output);
    console.log(`Trophy case saved: ${output}\nRun the command again to update your snapshot.`);
    if (!values['no-open']) await openCase(output);
  } else if (command === 'prepare') {
    const workspace = join(root, 'art/cli-smoke');
    if (windows && launcher.includes('%')) throw new Error('The smoke checkout path cannot contain % on Windows');
    mkdirSync(join(workspace, '.codex'), {recursive: true, mode: 0o700});
    const testDatabase = join(workspace, 'progress.sqlite');
    const linuxCommand = `${quote(join(root, 'bin/ada'))} hook ${quote(testDatabase)}`;
    const handler = {type: 'command', command: linuxCommand, timeout: 10};
    if (windows) handler.commandWindows = `"${launcher}" hook "${testDatabase}"`;
    const hooks = Object.fromEntries(['SessionStart', 'PostToolUse', 'SubagentStart'].map(event => [event, [{hooks: [handler]}]]));
    const hookFile = join(workspace, '.codex/hooks.json');
    const hookText = JSON.stringify({hooks}, null, 2) + '\n';
    if (existsSync(hookFile) && readFileSync(hookFile, 'utf8') !== hookText) throw new Error('Test hooks have changed; left the existing file untouched');
    if (!existsSync(hookFile)) writeFileSync(hookFile, hookText);
    if (!existsSync(join(workspace, 'sample.txt'))) writeFileSync(join(workspace, 'sample.txt'), 'before\n');
    const shellQuote = windows ? value => "'" + value.replaceAll("'", "''") + "'" : quote;
    const invocation = windows ? '& ' + shellQuote(launcher) : quote(launcher);
    console.log(`Local test workspace ready: ${workspace}\n\nLaunch:\n  codex --cd ${shellQuote(workspace)}\n\nReview and trust the three Ada hooks with /hooks, then start a fresh session in this folder.\nAsk: Use apply_patch to change sample.txt from before to after.\n\nRead test progress:\n  ${invocation} trophies ${shellQuote(testDatabase)}\n\nRe-running prepare preserves the test file and all earned progress.`);
  } else if (command === 'help') {
    console.log('Ada Codex CLI\n\n  ada prepare                    Prepare an isolated local Codex test\n  ada trophies [database] [--json] Show saved progress\n  ada case [database]              Open a visual trophy case\n    --output file.html --no-open   Save a snapshot without opening a browser\n  ada hook [database]              Process one Codex hook event on stdin\n\nRequires Node 22.13+ on PATH, or set ADA_NODE to the Node executable.');
  } else throw new Error('Unknown command; run ada help');
} catch (error) {
  if (command === 'hook') console.log(JSON.stringify({systemMessage: `Ada achievements could not save this event: ${error.message}`}));
  else { console.error(error.message); process.exitCode = 1; }
}
