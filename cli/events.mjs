import {classify} from '../hooks/catalog.ts';

// Shell status is optional: call-count awards never imply successful execution.
export function resultStatus(response, tool) {
  if (response && typeof response === 'object') {
    if (response.deny !== undefined || response.isError === true || response.error) return false;
    const code = response.exit_code ?? response.exitCode ?? response.metadata?.exit_code;
    if (typeof code === 'number') return code === 0;
    if (response.session_id && code == null) return null;
    if (typeof response.success === 'boolean') return response.success;
  }
  const output = typeof response === 'string' ? response : response?.output;
  if (typeof output === 'string') {
    if (tool === 'apply_patch' && /^Success\. Updated the following files:/m.test(output)) return true;
  }
  if (['Bash', 'exec_command', 'shell_command', 'shell', 'apply_patch'].includes(tool)) return null;
  return response == null ? null : true;
}

export function toolHits(event) {
  const tool = event.tool_name;
  const input = event.tool_input;
  if (typeof tool !== 'string' || !input || typeof input !== 'object') return [];
  if (event.tool_response?.deny !== undefined || event.tool_response?.isError === true || event.tool_response?.error) return [];
  const status = resultStatus(event.tool_response, tool);
  const shell = ['Bash', 'exec_command', 'shell_command', 'shell'].includes(tool);
  if (shell) {
    const command = input.command ?? input.cmd;
    const response = event.tool_response;
    // A live unified-exec process is counted only when its completion hook arrives.
    if (typeof command !== 'string' || (response?.session_id && status === null)) return [];
    const completed = typeof response === 'string' || status !== null || typeof response?.output === 'string';
    return completed ? [classify('Bash', input)] : [];
  }
  if (status !== true) return [];
  if (tool === 'apply_patch') {
    const patch = input.command ?? input.patch;
    if (typeof patch !== 'string') return [];
    const paths = [];
    for (const line of patch.split(/\r?\n/)) {
      const file = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/.exec(line);
      const move = /^\*\*\* Move to: (.+)$/.exec(line);
      if (file) paths.push(file[1]);
      if (move && paths.length) paths[paths.length - 1] = move[1];
    }
    return [...new Set(paths)].map(path => classify('Edit', {file_path: path}));
  }
  // SubagentStart counts the launch once; the spawning tool's completion must not count it again.
  if (['spawn_agent', 'Agent', 'Task', 'write_stdin'].includes(tool)) return [];
  if (['Edit', 'Write', 'MultiEdit', 'NotebookEdit'].includes(tool)) {
    const path = input.file_path ?? input.notebook_path;
    return typeof path === 'string' ? [classify('Edit', {file_path: path})] : [];
  }
  return [classify(tool, input)];
}

export function validateEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return false;
  if (!['SessionStart', 'PostToolUse', 'SubagentStart'].includes(event.hook_event_name)) return false;
  if (typeof event.session_id !== 'string' || !event.session_id || event.session_id.length > 512) return false;
  if (event.hook_event_name === 'SessionStart' && !['startup', 'resume', 'clear', 'compact', 'fork'].includes(event.source)) return false;
  if (event.hook_event_name === 'PostToolUse' && (typeof event.tool_use_id !== 'string' || !event.tool_use_id)) return false;
  if (event.hook_event_name === 'SubagentStart' && (typeof event.agent_id !== 'string' || !event.agent_id)) return false;
  return true;
}
