// Everything that names the host, the plugin or its art. A re-skin (e.g. the Codex version) edits this file,
// theme.js and the art; index.html's copy block holds the prose that still names the host.
import {CATALOG as SHARED, POINTS} from '../../hooks/catalog.ts';
export {POINTS};
// Match the Codex adapter's host-specific names without changing saved achievement IDs.
export const CATALOG = SHARED.map(row => ({...row, ...({
  claudemd: {blurb: 'Wrote your first AGENTS.md.'},
  settings: {blurb: 'Changed your Codex settings.'},
  mod: {title: 'Plugin Maker', blurb: 'Wrote your first Codex plugin file.'},
  slashcmd: {blurb: 'Made your first custom Codex prompt.'},
}[row.id] ?? {})}));

export const CONFIG = {
  name: "Ada's Achievements",
  host: 'Codex',
  plugin: 'ada-achievements-codex',
  repo: 'https://github.com/fatgeek/ada-achievements-codex',
  install: ['codex plugin marketplace add fatgeek/ada-achievements-codex', 'codex plugin add ada-achievements-codex@ada-local'],
  tiers: ['Bronze', 'Silver', 'Gold', 'Legendary'],
  badgeGroups: [['Bronze'], ['Silver', 'Gold', 'Legendary']],   // the badge case's tier groups
  badgeSrc: '../art/paper-automata/badges', // relative to promo/
  badgeStyles: ['aura', 'ring'],         // one sub-folder per style: <style>/<id>.png
  heroImage: 'img/ada-hello.webp',       // the character on the hero stage (its speech bubble at top right)
  chimeSrc: '../assets/sounds/unlock.wav',
  demoSrc: '../docs/ada-achievements-unlock.mp4',
  heroIds: ['code', 'claudemd', 'mcp', 'mod', 'fork', 'polyglot', 'streak7', 'streak100'],
  disclaimer: 'Unofficial community project. Not affiliated with, sponsored or endorsed by OpenAI. Codex and ChatGPT are OpenAI trademarks.',
};
