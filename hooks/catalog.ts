// Codex achievement rules, shared by the tracker, gallery and badge builder.

export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Legendary'

export const POINTS: Record<Tier, number> = { Bronze: 10, Silver: 25, Gold: 50, Legendary: 100 }
export const TIER_COLOR: Record<Tier, string> = {
  Bronze: '#CD7F32',
  Silver: '#A8A9AD',
  Gold: '#D4A017',
  Legendary: '#D97757',
}

// Kept across sessions in SQLite. Legacy fields remain readable after upgrades.
export type Progress = {
  counts: Record<string, number>
  hosts: string[]
  exts: string[]
  days: string[]
  unlocked: Record<string, string>
}

// This session only.
export type SessionStats = { tools: number; agents: number; kinds: string[]; failed: string[] }

export type Stats = { p: Progress; s: SessionStats }

export const emptyProgress = (): Progress => ({
  counts: {}, hosts: [], exts: [], days: [], unlocked: {},
})
export const emptySession = (): SessionStats => ({ tools: 0, agents: 0, kinds: [], failed: [] })

type Row = { id: string; tier: Tier; title: string; blurb: string; test: (x: Stats) => boolean }

const c = (x: Stats, k: string) => x.p.counts[k] ?? 0
const first = (id: string, title: string, blurb: string, key = id): Row =>
  ({ id, tier: 'Bronze', title, blurb, test: x => c(x, key) > 0 })
const many = (id: string, tier: Tier, title: string, blurb: string, key: string, n: number): Row =>
  ({ id, tier, title, blurb, test: x => c(x, key) >= n })

export const CATALOG: Row[] = [
  first('hello', 'Hello, World', 'Started your first session.', 'session'),
  first('code', 'First Draft', 'Edited your first file.', 'edit'),
  first('envexample', 'Key Keeper', 'Edited an .env.example or .env.sample file.'),
  first('fork', 'Déjà Vu', 'Picked up a forked or resumed chat.'),
  first('agent', 'Delegator', 'Sent out your first subagent.'),
  first('showcase', 'Gallery Opening', 'Edited your first HTML file.', 'html'),
  first('package', 'Pack It Up', 'Edited a package manifest.'),
  first('json', 'Detail Detective', 'Edited your first JSON file.'),
  first('plan', 'Plan Ahead', 'Presented your first plan.'),
  first('ask', 'Twenty Questions', 'Asked you a question.'),
  first('http', 'Request Line', 'Edited an .http or .rest request file.'),
  first('license', 'Seal of Approval', 'Edited a LICENSE or LICENCE file.'),
  first('changelog', 'Care Package', 'Edited a CHANGELOG file.'),
  first('script', 'Toolbox', 'Edited a shell or PowerShell script.'),
  first('skillmade', 'Skill Smith', 'Edited a SKILL.md file.'),
  first('mod', 'Plugin Maker', 'Edited a Codex plugin file.'),
  first('notes', 'Paper Trail', 'Edited a NOTES.md or MEMORY.md file.'),
  first('transcript', 'Voice Notes', 'Edited a transcript.md file.'),
  first('svg', 'Vector Artist', 'Edited your first SVG file.'),
  first('captions', 'Caption This', 'Edited an SRT or VTT caption file.'),
  first('mcp', 'Plugged In', 'Used your first MCP tool.'),
  first('claudemd', 'Ground Rules', 'Edited your first AGENTS.md.'),
  first('settings', 'Tinkerer', 'Edited .codex/config.toml.'),
  first('slashcmd', 'Shortcut', 'Edited a custom Codex prompt file.'),
  first('worktree', 'Branching Out', 'Edited a file under .codex/worktrees/.'),
  first('automation', 'Automation Station', 'Edited a GitHub Actions workflow.'),
  first('testwriter', 'Test Builder', 'Edited an automated test file.'),
  first('container', 'Container Craft', 'Edited a Dockerfile or Compose file.'),

  many('bash100', 'Silver', 'Shell Collector', 'Completed 100 shell tool calls, regardless of exit status.', 'shell', 100),
  many('edit500', 'Silver', 'Prolific', 'Made 500 file edits.', 'edit', 500),
  many('session50', 'Silver', 'Regular', 'Started 50 sessions.', 'session', 50),
  { id: 'swarm', tier: 'Silver', title: 'Swarm', blurb: 'Ran 5 subagents in one session.', test: x => x.s.agents >= 5 },
  many('html25', 'Silver', 'Curator', 'Made 25 HTML file edits.', 'html', 25),
  { id: 'types10', tier: 'Silver', title: 'Globetrotter', blurb: 'Edited 10 kinds of file.', test: x => x.p.exts.length >= 10 },
  many('night', 'Silver', 'Night Owl', 'Started a session between midnight and 5am.', 'night', 1),
  many('early', 'Silver', 'Early Bird', 'Started a session between 5 and 7am.', 'early', 1),
  many('weekend', 'Silver', 'Weekend Warrior', 'Worked on a weekend.', 'weekend', 1),
  { id: 'polyglot', tier: 'Silver', title: 'Polyglot', blurb: 'Edited 5 kinds of file.', test: x => x.p.exts.length >= 5 },
  many('docs50', 'Silver', 'Bookworm', 'Made 50 Markdown file edits.', 'docs', 50),
  { id: 'marathon', tier: 'Silver', title: 'Marathon', blurb: 'Made 200 tool calls in one session.', test: x => x.s.tools >= 200 },
  many('return10', 'Silver', 'Comeback Kid', 'Picked up 10 resumed or forked chats.', 'fork', 10),

  many('bash1000', 'Gold', 'Thousand Commands', 'Completed 1,000 shell tool calls, regardless of exit status.', 'shell', 1000),
  many('session100', 'Gold', 'Centurion', 'Started 100 sessions.', 'session', 100),
  { id: 'streak7', tier: 'Gold', title: 'Week Streak', blurb: 'Worked seven days in a row.', test: x => streak(x.p.days) >= 7 },
  { id: 'streak30', tier: 'Gold', title: 'Iron Streak', blurb: 'Worked 30 days in a row.', test: x => streak(x.p.days) >= 30 },
  many('creative100', 'Gold', 'Studio Mogul', 'Made 100 HTML, CSS, SVG or caption file edits.', 'creative', 100),
  { id: 'fullstackfiles', tier: 'Gold', title: 'Full Stack', blurb: 'Edited markup, styles, code, data and Markdown in one session.',
    test: x => ['markup', 'styles', 'codefile', 'datafile', 'docs'].every(k => x.s.kinds.includes(k)) },
  many('release50', 'Gold', 'Shipyard', 'Made 50 package manifest or CHANGELOG edits.', 'release', 50),

  { id: 'streak100', tier: 'Legendary', title: 'Centennial', blurb: 'Worked 100 days in a row.', test: x => streak(x.p.days) >= 100 },
  { id: 'completionist', tier: 'Legendary', title: 'Completionist', blurb: 'Unlocked every other achievement.',
    test: x => CATALOG.every(row => row.id === 'completionist' || Boolean(x.p.unlocked[row.id])) },
]

// Days run in a row, ending on the latest recorded day.
export function streak(days: string[]): number {
  const sorted = [...new Set(days)].sort()
  if (sorted.length === 0) return 0
  let n = 1
  for (let i = sorted.length - 1; i > 0; i--) {
    const gap = (Date.parse(sorted[i] ?? '') - Date.parse(sorted[i - 1] ?? '')) / 86_400_000
    if (gap !== 1) break
    n++
  }
  return n
}

export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// File categories come from paths reported by a successful patch, never its contents.
export type Hit = { keys: string[]; ext?: string }

export function classify(tool: string, input: Record<string, unknown>): Hit {
  const keys: string[] = []
  const path = typeof input.file_path === 'string' ? input.file_path.replaceAll('\\', '/') : ''
  const name = path.split('/').at(-1)?.toLowerCase() ?? ''
  let ext: string | undefined
  if (tool === 'Edit') {
    keys.push('edit')
    ext = /\.([a-z0-9]+)$/.exec(name)?.[1]
    if (ext === 'html' || ext === 'htm') keys.push('html', 'markup', 'creative')
    if (ext === 'css' || ext === 'scss' || ext === 'sass') keys.push('styles', 'creative')
    if (ext === 'svg') keys.push('svg', 'markup', 'creative')
    if (['js', 'jsx', 'ts', 'tsx', 'py', 'rs', 'go', 'java', 'cs', 'rb'].includes(ext ?? '')) keys.push('codefile')
    if (ext === 'json') keys.push('json', 'datafile')
    if (['yaml', 'yml', 'toml', 'xml'].includes(ext ?? '')) keys.push('datafile')
    if (ext === 'md' || ext === 'mdx') keys.push('docs')
    if (ext === 'http' || ext === 'rest') keys.push('http')
    if (['sh', 'bash', 'zsh', 'ps1', 'bat', 'cmd'].includes(ext ?? '')) keys.push('script')
    if (ext === 'srt' || ext === 'vtt') keys.push('captions', 'creative')
    if (/^\.env\.(example|sample)$/.test(name)) keys.push('envexample')
    if (/^(package\.json|cargo\.toml|pyproject\.toml|go\.mod|gemfile|composer\.json)$/.test(name)) keys.push('package', 'release')
    if (/^licen[cs]e(?:\.[a-z0-9]+)?$/.test(name)) keys.push('license')
    if (/^changelog(?:\.[a-z0-9]+)?$/.test(name)) keys.push('changelog', 'release')
    if (/^(notes|memory)\.md$/.test(name)) keys.push('notes')
    if (name === 'transcript.md') keys.push('transcript')
    if (name === 'skill.md') keys.push('skillmade')
    if (name === 'agents.md') keys.push('claudemd')
    if (/(^|\/)\.codex\/config\.toml$/.test(path)) keys.push('settings')
    if (/(^|\/)\.codex\/plugins\/|(^|\/)plugin\.json$|(^|\/)\.agents\/plugins\/marketplace\.json$/.test(path)) keys.push('mod')
    if (/(^|\/)\.codex\/prompts\/.+\.md$/.test(path)) keys.push('slashcmd')
    if (/(^|\/)\.codex\/worktrees\//.test(path)) keys.push('worktree')
    if (/(^|\/)\.github\/workflows\/.+\.ya?ml$/.test(path)) keys.push('automation')
    if (/(^|\/)(tests?|__tests__)\/|(?:^|[._-])(test|spec)(?:[._-]|$)/.test(path.toLowerCase())) keys.push('testwriter')
    if (/^dockerfile(?:\..+)?$|^(?:docker-)?compose(?:[.-].+)?\.ya?ml$/.test(name)) keys.push('container')
  }
  if (tool === 'Bash') keys.push('shell')
  if (tool === 'update_plan') keys.push('plan')
  if (tool === 'request_user_input') keys.push('ask')
  if (/^mcp__/.test(tool)) keys.push('mcp')
  return {keys: [...new Set(keys)], ext}
}

const add = (list: string[], v?: string) => (v && !list.includes(v) ? [...list, v] : list)

export function apply(x: Stats, hit: Hit): Stats {
  const counts = { ...x.p.counts }
  // Old successful-shell counts are also completed calls; carry them forward once.
  if (counts.shell === undefined && counts.bash !== undefined) counts.shell = counts.bash
  for (const k of hit.keys) counts[k] = (counts[k] ?? 0) + 1
  return {
    p: {
      ...x.p,
      counts,
      exts: add(x.p.exts, hit.ext),
    },
    s: {
      ...x.s,
      tools: x.s.tools + 1,
      agents: x.s.agents + (hit.keys.includes('agent') ? 1 : 0),
      kinds: hit.keys.reduce(add, x.s.kinds),
    },
  }
}

// Ids newly earned, in catalog order; Completionist is judged after the rest land.
export function earned(x: Stats): string[] {
  const got = CATALOG.filter(r => r.id !== 'completionist' && !x.p.unlocked[r.id] && r.test(x)).map(r => r.id)
  const after = { ...x, p: { ...x.p, unlocked: { ...x.p.unlocked, ...Object.fromEntries(got.map(id => [id, 'x'])) } } }
  const last = CATALOG.find(r => r.id === 'completionist')
  if (last && !x.p.unlocked.completionist && last.test(after)) got.push('completionist')
  return got
}
