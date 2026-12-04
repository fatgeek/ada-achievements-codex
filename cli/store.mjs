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
  db.exec(`CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS seen (session TEXT NOT NULL, event TEXT NOT NULL, PRIMARY KEY(session,event));`);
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
