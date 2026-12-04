import {readFileSync, mkdirSync, writeFileSync, existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CATALOG, POINTS, emptyProgress} from '../hooks/catalog.ts';
import {openStore, readState, handleEvent} from './store.mjs';
import {validateEvent} from './events.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const [command = 'help', ...args] = process.argv.slice(2);
const database = resolve(args.find(arg => arg !== '--json') ?? join(homedir(), '.local/share/ada-achievements-codex/progress.sqlite'));
const rows = CATALOG.map(row => ({...row, ...({
  claudemd: {blurb: 'Wrote your first AGENTS.md.'},
  settings: {blurb: 'Changed your Codex settings.'},
  mod: {title: 'Plugin Maker', blurb: 'Wrote your first Codex plugin file.'},
  slashcmd: {blurb: 'Made your first custom Codex prompt.'},
}[row.id] ?? {})}));
const notice = ids => ids.map(id => {
  const row = rows.find(row => row.id === id);
  return `★ ACHIEVEMENT UNLOCKED · ${row.tier} · ${row.title} — ${row.blurb} (+${POINTS[row.tier]})`;
}).join('\n');
const quote = value => `'${value.replaceAll("'", "'\\''")}'`;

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
    let p = emptyProgress();
    if (existsSync(database)) {
      const db = openStore(database);
      try { p = readState(db, 'progress', p); } finally { db.close(); }
    }
    const unlocked = rows.filter(row => p.unlocked[row.id]);
    const points = unlocked.reduce((sum, row) => sum + POINTS[row.tier], 0);
    if (args.includes('--json')) {
      console.log(JSON.stringify({database, unlocked: unlocked.length, total: rows.length, points, progress: p,
        achievements: rows.map(({test, ...row}) => ({...row, unlockedAt: p.unlocked[row.id] ?? null,
          badges: Object.fromEntries(['aura', 'ring'].map(style => [style, join(root, 'art/paper-automata/badges', style, `${row.id}.png`)]))}))}, null, 2));
    } else {
      const blue = process.stdout.isTTY && !process.env.NO_COLOR;
      const color = text => blue ? `\x1b[38;2;79;107;255m${text}\x1b[0m` : text;
      console.log(color(`Ada's Achievements · ${unlocked.length}/${rows.length} · ${points} pts`));
      for (const tier of ['Bronze', 'Silver', 'Gold', 'Legendary']) {
        console.log(`\n${tier}`);
        for (const row of rows.filter(row => row.tier === tier)) {
          console.log(p.unlocked[row.id] ? color(`  ★ ${row.title} — ${row.blurb}`) : `  · ???`);
        }
      }
    }
  } else if (command === 'prepare') {
    const workspace = join(root, 'art/cli-smoke');
    mkdirSync(join(workspace, '.codex'), {recursive: true, mode: 0o700});
    const hook = `${quote(join(root, 'bin/ada'))} hook ${quote(join(workspace, 'progress.sqlite'))}`;
    const hooks = Object.fromEntries(['SessionStart', 'PostToolUse', 'SubagentStart'].map(event => [event, [{hooks: [{type: 'command', command: hook, timeout: 10}]}]]));
    const hookFile = join(workspace, '.codex/hooks.json');
    const hookText = JSON.stringify({hooks}, null, 2) + '\n';
    if (existsSync(hookFile) && readFileSync(hookFile, 'utf8') !== hookText) throw new Error('Test hooks have changed; left the existing file untouched');
    if (!existsSync(hookFile)) writeFileSync(hookFile, hookText);
    if (!existsSync(join(workspace, 'sample.txt'))) writeFileSync(join(workspace, 'sample.txt'), 'before\n');
    console.log(`Local test workspace ready: ${workspace}\n\nLaunch:\n  codex --cd ${quote(workspace)}\n\nReview and trust the three Ada hooks with /hooks, then start a fresh session in this folder.\nAsk: Use apply_patch to change sample.txt from before to after.\n\nRead test progress:\n  ${quote(join(root, 'bin/ada'))} trophies ${quote(join(workspace, 'progress.sqlite'))}\n\nRe-running prepare preserves the test file and all earned progress.`);
  } else if (command === 'help') {
    console.log('Ada Codex CLI\n\n  bin/ada prepare                    Prepare an isolated local Codex test\n  bin/ada trophies [database] [--json] Show saved progress\n  bin/ada hook [database]              Process one Codex hook event on stdin\n\nRequires Node 22.13+. The remotehost launcher uses the shared video-toolkit Node.');
  } else throw new Error('Unknown command; run bin/ada help');
} catch (error) {
  if (command === 'hook') console.log(JSON.stringify({systemMessage: `Ada achievements could not save this event: ${error.message}`}));
  else { console.error(error.message); process.exitCode = 1; }
}
