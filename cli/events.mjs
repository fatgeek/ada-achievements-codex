import {createHash} from 'node:crypto';
import {classify, judge} from '../hooks/catalog.ts';

export const commandHash = command => createHash('sha256').update(command).digest('hex');

// shortcut: unknown shell results earn nothing; extend this parser when a new Codex envelope is observed.
export function resultStatus(response, tool) {
  if (response && typeof response === 'object') {
    if (response.deny !== undefined || response.isError === true || response.error) return false;
    const code = response.exit_code ?? response.exitCode ?? response.metadata?.exit_code;
    if (typeof code === 'number') return code === 0;
    if (response.session_id && code == null) return null;
    if (response.success === true) return true;
  }
  const output = typeof response === 'string' ? response : response?.output;
  if (typeof output === 'string') {
    const code = /Process exited with code (-?\d+)/i.exec(output);
    if (code) return Number(code[1]) === 0;
    if (tool === 'apply_patch' && /^Success\. Updated the following files:/m.test(output)) return true;
  }
  if (['Bash', 'exec_command', 'shell_command', 'shell', 'apply_patch'].includes(tool)) return null;
  return response == null ? null : true;
}

function edit(path) {
  path = path.replaceAll('\\', '/');
  const hit = classify('Edit', {file_path: path});
  hit.keys = hit.keys.filter(key => !['claudemd', 'settings', 'mod', 'memory', 'slashcmd', 'worktree'].includes(key));
  if (/(^|\/)AGENTS\.md$/.test(path)) hit.keys.push('claudemd');
  if (/(^|\/)\.codex\/config\.toml$/.test(path)) hit.keys.push('settings');
  if (/(^|\/)\.codex\/plugins\/|(^|\/)plugin\.json$|(^|\/)\.agents\/plugins\/marketplace\.json$/.test(path)) hit.keys.push('mod');
  if (/(^|\/)\.codex\/prompts\/.+\.md$/.test(path)) hit.keys.push('slashcmd');
  if (/(^|\/)\.codex\/worktrees\//.test(path)) hit.keys.push('worktree');
  return hit;
}

export function toolHits(event, session) {
  const tool = event.tool_name;
  const input = event.tool_input;
  if (typeof tool !== 'string' || !input || typeof input !== 'object') return [];
  if (event.tool_response?.deny !== undefined) return [];
  const status = resultStatus(event.tool_response, tool);
  const shell = ['Bash', 'exec_command', 'shell_command', 'shell'].includes(tool);
  if (shell) {
    const command = input.command ?? input.cmd;
    if (typeof command !== 'string' || status === null) return [];
    const hash = commandHash(command);
    const failed = session.failed.includes(hash) ? [command] : [];
    const judged = judge('Bash', {command}, {isError: !status}, failed);
    if (!status) session.failed = [...new Set([...session.failed, hash])].slice(-50);
    else session.failed = session.failed.filter(item => item !== hash);
    return judged.hit ? [judged.hit] : [];
  }
  if (status !== true) return [];
  if (tool === 'apply_patch') {
    const patch = input.command ?? input.patch;
    if (typeof patch !== 'string') return [];
    const paths = [];
    for (const line of patch.split('\n')) {
      const file = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/.exec(line);
      const move = /^\*\*\* Move to: (.+)$/.exec(line);
      if (file) paths.push(file[1]);
      if (move && paths.length) paths[paths.length - 1] = move[1];
    }
    return [...new Set(paths)].map(edit);
  }
  // SubagentStart counts the launch once; the spawning tool's completion must not count it again.
  if (['spawn_agent', 'Agent', 'Task', 'write_stdin'].includes(tool)) return [];
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const path = input.file_path ?? input.notebook_path;
    return typeof path === 'string' ? [edit(path)] : [];
  }
  const aliases = {update_plan: 'ExitPlanMode', request_user_input: 'AskUserQuestion', read_file: 'Read'};
  return [classify(aliases[tool] ?? tool, input)];
}

export function validateEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) throw new Error('Expected a hook event object');
  if (!['SessionStart', 'PostToolUse', 'SubagentStart'].includes(event.hook_event_name)) return false;
  if (typeof event.session_id !== 'string' || !event.session_id || event.session_id.length > 512) throw new Error('Missing or invalid session_id');
  if (event.hook_event_name === 'SessionStart' && !['startup', 'resume', 'clear', 'compact', 'fork'].includes(event.source)) throw new Error('Invalid session source');
  if (event.hook_event_name === 'PostToolUse' && (typeof event.tool_use_id !== 'string' || !event.tool_use_id)) throw new Error('Missing tool_use_id');
  if (event.hook_event_name === 'SubagentStart' && (typeof event.agent_id !== 'string' || !event.agent_id)) throw new Error('Missing agent_id');
  return true;
}
