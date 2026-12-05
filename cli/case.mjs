import {readFileSync, writeFileSync, mkdirSync, lstatSync, renameSync, rmSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join, resolve, extname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {renderTrophyCase} from '../case/trophy-case.mjs';
import {THEME} from '../promo/site/theme.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const marker = '<!-- Ada Codex trophy case export v1 -->';
const data = (path, mime) => `data:${mime};base64,${readFileSync(path).toString('base64')}`;
const badgeImage = row => {
  if (!row.unlockedAt) return '';
  for (const path of [join(root, 'promo/site/img/badge-details/aura', `${row.id}.png`), row.badges?.aura].filter(Boolean)) {
    try { return data(path, 'image/png'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return ''; // The renderer keeps earned text and substitutes a tier medal when art is missing.
};

export function writeCase(trophies, destination) {
  const output = resolve(destination ?? join(homedir(), '.local/share/ada-achievements-codex/trophy-case.html'));
  if (extname(output).toLowerCase() !== '.html') throw new Error('Choose an .html file for the trophy case.');
  try {
    const stat = lstatSync(output);
    if (!stat.isFile() || stat.isSymbolicLink() || !readFileSync(output, 'utf8').startsWith(marker)) {
      throw new Error('Refusing to replace an unrelated file; choose a new --output file.html.');
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const snapshot = {
    edition: {name: 'Codex', title: "Ada's Achievements"}, theme: THEME, style: 'aura',
    fonts: {
      comic: data(join(root, 'promo/site/fonts/bangers-400-latin.woff2'), 'font/woff2'),
      text: data(join(root, 'promo/site/fonts/work-sans-latin.woff2'), 'font/woff2'),
    },
    generatedAt: new Date().toISOString(),
    badges: trophies.achievements.map(row => ({id: row.id, title: row.title, blurb: row.blurb,
      tier: row.tier, points: row.points, earned: Boolean(row.unlockedAt), unlockedAt: row.unlockedAt,
      image: badgeImage(row)})),
  };
  const licenses = ['bangers-OFL.txt', 'worksans-OFL.txt'].map(file => readFileSync(join(root, 'promo/site/fonts', file), 'utf8')).join('\n\n');
  const html = `${marker}\n<!-- Embedded font licenses\n${licenses}\n-->\n${renderTrophyCase(snapshot)}`;
  mkdirSync(dirname(output), {recursive: true, mode: 0o700});
  const temporary = join(dirname(output), `.ada-case-${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, html, {flag: 'wx', mode: 0o600});
    renameSync(temporary, output);
  } finally { rmSync(temporary, {force: true}); }
  return output;
}

export async function openCase(output) {
  if (process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
    console.log('No desktop browser on this host. Open the saved HTML on your computer.');
    return;
  }
  const url = pathToFileURL(output).href;
  const [command, args] = process.platform === 'win32'
    ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  await new Promise(resolve => {
    const child = spawn(command, args, {shell: false, detached: true, stdio: 'ignore'});
    child.once('error', () => { console.error('Could not open a browser. Open the saved HTML directly.'); resolve(); });
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}
