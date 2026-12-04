import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {apply, earned, emptyProgress, emptySession, localDay} from '../hooks/catalog.ts';
import {toolHits, validateEvent, resultStatus} from './events.mjs';

export function openStore(path, {readOnly = false} = {}) {
  if (!readOnly) mkdirSync(dirname(path), {recursive: true, mode: 0o700});
  const db = new DatabaseSync(path, {readOnly});
  db.exec('PRAGMA busy_timeout=5000');
  if (readOnly) return db;
  const needsActivityMigration = !db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='sessions'").get();
  db.exec(`CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS seen (session TEXT NOT NULL, event TEXT NOT NULL, PRIMARY KEY(session,event));
    CREATE TABLE IF NOT EXISTS sessions (session TEXT PRIMARY KEY, last_seen INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS sessions_last_seen ON sessions(last_seen);`);
  if (needsActivityMigration) {
    db.prepare("INSERT OR IGNORE INTO sessions SELECT substr(key,9),? FROM state WHERE key LIKE 'session:%'").run(Date.now());
  }
  return db;
}

export function readState(db, key, fallback) {
  const row = db.prepare('SELECT value FROM state WHERE key=?').get(key);
  return row ? JSON.parse(row.value) : fallback;
}

function writeState(db, key, value) {
  db.prepare('INSERT INTO state VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, JSON.stringify(value));
}

export function handleEvent(db, event, now = new Date()) {
  if (!validateEvent(event)) return [];
  db.exec('BEGIN IMMEDIATE');
  try {
    // Touch before pruning so a resumed session keeps its existing callback ledger.
    db.prepare('INSERT INTO sessions VALUES (?,?) ON CONFLICT(session) DO UPDATE SET last_seen=excluded.last_seen').run(event.session_id, now.getTime());
    // shortcut: deduplication expires after 90 idle days; extend if the host replays older callbacks.
    const cutoff = now.getTime() - 90 * 24 * 60 * 60 * 1000;
    db.prepare('DELETE FROM seen WHERE session IN (SELECT session FROM sessions WHERE last_seen < ?)').run(cutoff);
    db.prepare("DELETE FROM state WHERE key IN (SELECT 'session:' || session FROM sessions WHERE last_seen < ?)").run(cutoff);
    db.prepare('DELETE FROM sessions WHERE last_seen < ?').run(cutoff);
    const key = `session:${event.session_id}`;
    const kept = readState(db, key, null);
    let s = kept ?? emptySession();
    let p = readState(db, 'progress', emptyProgress());
    let hits = [];
    const kind = event.hook_event_name;
    if (kind === 'SessionStart') {
      if (!kept && event.source !== 'compact') {
        const hour = now.getHours();
        const keys = ['session'];
        if (hour < 5) keys.push('night');
        else if (hour < 7) keys.push('early');
        if ([0, 6].includes(now.getDay())) keys.push('weekend');
        hits = [{keys}];
      }
      if (['resume', 'fork'].includes(event.source) && !s.resumed) {
        s.resumed = true;
        if (hits.length) hits[0].keys.push('fork');
        else hits = [{keys: ['fork']}];
      }
    } else {
      const id = `${kind}:${kind === 'PostToolUse' ? event.tool_use_id : event.agent_id}`;
      if (kind === 'SubagentStart' || resultStatus(event.tool_response, event.tool_name) !== null) {
        const inserted = db.prepare('INSERT OR IGNORE INTO seen VALUES (?,?)').run(event.session_id, id);
        if (inserted.changes) hits = kind === 'SubagentStart' ? [{keys: ['agent']}] : toolHits(event, s);
      }
    }
    const toolsBefore = s.tools;
    for (const hit of hits) ({p, s} = apply({p, s}, hit));
    // A multi-file patch edits several files but is one completed tool call.
    s.tools = toolsBefore + (hits.length && kind !== 'SessionStart' ? 1 : 0);
    let ids = [];
    if (hits.length) {
      p.days = [...new Set([...p.days, localDay(now)])].slice(-400);
      ids = earned({p, s});
      for (const id of ids) p.unlocked[id] = now.toISOString();
      writeState(db, 'progress', p);
    }
    writeState(db, key, s);
    db.exec('COMMIT');
    return ids;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
