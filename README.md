# Ada's Achievements for Codex

Earn achievements as you work in Codex, from your first edit to a 100-day streak. Keep a local trophy case with 50 Paper Automata badges in four tiers. An optional Windows companion adds a cobalt popup and coin chime.

Ada is named for [Ada Lovelace](https://en.wikipedia.org/wiki/Ada_Lovelace), who in 1843 published what is often called the first computer program.

For Claude Code, see [Ada's Achievements for Claude](https://github.com/fatgeek/ada-achievements-claude).

<img src="art/paper-automata/badges/aura/code.png" width="180" alt="Paper Automata First Draft badge with a bronze aura"> <img src="art/paper-automata/badges/ring/code.png" width="180" alt="The same badge in a bronze medal ring">

## Install

Requires a Codex client with lifecycle hooks and Node 22.13+ on `PATH`. Set `ADA_NODE` to a Node executable if you use a different location. No additional runtime packages are needed.

Run in a terminal on the machine where Codex runs:

```bash
codex plugin marketplace add fatgeek/ada-achievements-codex
codex plugin add ada-achievements-codex@ada-local
```

Restart Codex, review and trust the three Ada hooks in `/hooks`, then start a fresh session. Linux and Windows launchers are included; Windows needs neither Bash nor WSL.

A successful file edit with `apply_patch` earns **First Draft**. Ask Codex to show your achievements to see your saved trophy case. Native achievement notices use your Codex client's styling; their visibility varies by client. The Windows companion supplies the illustrated popup and sound.

## Visual trophy case

Open a private visual view of your achievements from a source checkout:

```bash
./bin/ada case
```

On Windows, run `.\bin\ada.cmd case`. The page shows earned badges and unlock dates, locked silhouettes, and points per tier. Select a badge for its larger artwork and description.

The command reads your existing progress without awarding or changing anything. It saves one offline HTML file in your Ada data folder and opens your browser when a desktop is available. Run it again to update the snapshot. For a remote host, add `--no-open`, then copy the saved HTML to your computer; its art and fonts are embedded. Use `--output my-case.html` for a different destination or pass a database path to view isolated test progress. Keep the exported file private.

## Windows popup and chime

[Watch the 16-second demo](docs/ada-achievements-unlock.mp4). It illustrates the companion popup and original chime; the Codex session is rendered, rather than recorded.

Get a source checkout for the companion and badge tools:

```bash
git clone https://github.com/fatgeek/ada-achievements-codex.git
cd ada-achievements-codex
```

From that folder, run in Windows PowerShell before earning an achievement:

```powershell
powershell.exe -NoProfile -STA -File .\bin\ada-popup.ps1
```

If Codex runs on a remote Linux host, use your SSH host alias and the absolute path to its Ada launcher:

```powershell
powershell.exe -NoProfile -STA -File .\bin\ada-popup.ps1 -SshHost myserver -RemotePath '/home/me/ada-achievements-codex/bin/ada'
```

The remote machine also needs a source checkout and Node 22.13+ available to that launcher. Supply both remote parameters. Add `-Database` to watch a different local or remote trophy database.

The companion checks for new achievements every ten seconds and displays each one once while running. Earlier unlocks remain in the trophy case. Press Ctrl+C to stop it.

- `-BadgeStyle ring` selects medal rings instead of auras.
- `-Mute` turns off the chime.
- `-Preview` shows a sample popup without earning anything.
- `-BadgeDir <folder>` uses your own character badges.

## Your own character

From a source checkout, use any image generator to make poses for your character. The badge tool requires Python 3, Pillow and NumPy.

1. Print one prompt per achievement:
   ```bash
   python3 tools/make_badges.py prompts "a small green paper dragon in a cobalt hoodie" > prompts.txt
   ```
2. Save each generated pose as `poses/<id>.png`, using the ID at the start of its prompt. Use a transparent PNG or a flat magenta (`#FF00FF`) background.
3. Build both badge styles:
   ```bash
   python3 tools/make_badges.py build poses ~/my-badges
   ```
4. Start the Windows companion with `-BadgeDir` set to that folder's absolute path.

The folder contains `aura/<id>.png` and `ring/<id>.png`. Missing or unreadable custom art falls back to Ada's badge, then to a star. You can replace a few badges at a time.

## Progress and privacy

Progress is saved at `~/.local/share/ada-achievements-codex/progress.sqlite`. From a source checkout, run `./bin/ada trophies` on Linux or `.\bin\ada.cmd trophies` on Windows to read it. Add `--json` for structured output.

The database stores counters, unlock times, session/tool identifiers and file extensions. Earlier versions’ hostnames and command hashes remain in existing databases but are no longer collected. Command text, patches, tool output and transcripts are not saved. Hook tracking and trophy commands make no network calls. The optional remote companion reads trophy data over SSH.

Existing unlock timestamps and counters are retained. Retired badge IDs stay in the JSON progress record; they do not count toward the current trophy total or Completionist. Replacement badges have new IDs and must be earned through their own rules. Previous successful-command counts carry forward into completed-call totals. Session details and callback IDs expire after 90 days without activity; resuming a session refreshes its activity before cleanup. A callback re-delivered after its session has expired can be counted again. Existing databases receive a 90-day grace period when activity tracking is added. Errors preserve existing progress and report without blocking your work.

## Current limits

- All 50 current badges have an unlock path through supported Codex hooks. See the [badge guide](docs/BADGES.md) for every rule.
- File badges count successful `apply_patch` edits, including each file in a multi-file patch. Edits made through a shell command do not supply file-patch events.
- Shell Collector and Thousand Commands count completed shell tool calls, including nonzero exits. No award claims that tests passed, a push succeeded, or a remote host was reached; the tested client does not expose that evidence reliably.
- Plans and questions use Codex’s local tools. Delegator and Swarm require subagent support; Plugged In requires a configured MCP tool. These are supported Codex features, not hosted web-search or media-generation guesses.
- Native notices depend on the Codex client. The Windows companion shows only achievements earned after it starts.
- Hook-bearing plugins use manual distribution and are currently ineligible for the public OpenAI plugin directory.

## Development and testing

To test in an isolated workspace, follow the [Linux checklist](docs/CLI-TEST.md) or [Windows checklist](docs/GUI-TEST.md). Both include recorded results and preserve existing progress. Install from a checkout with `codex plugin marketplace add .` before the same plugin-add command above. Source changes require a reinstall or version update to reach an installed snapshot.

```bash
node --experimental-strip-types --disable-warning=ExperimentalWarning --test cli/cli.test.mjs cli/catalog.test.mjs cli/reachability.test.mjs cli/case.test.mjs case/trophy-case.test.mjs promo/site/site.test.mjs

# With PowerShell available; mocks the data sources and opens no popup:
pwsh -NoProfile -File cli/popup.test.ps1
```

The tests cover achievement rules, persistence, concurrent writes, duplicate delivery, failures, corruption preservation, event mapping, packaging and isolated test preparation. See [the landing-page adaptation guide](promo/site/ADAPTING.md) for site builds, and [the demo source](promo/UnlockDemo.jsx) for the rendered movie. Build the site with `npm ci` and `npm run site` from `promo`; output goes to `promo/out/site/`.

Based on [Ada's Achievements for Claude](https://github.com/fatgeek/ada-achievements-claude), under the included MIT license. The original rings, auras and badge tools are retained. Codex artwork lives in `art/paper-automata/badges/`.

References: [Codex hooks](https://learn.chatgpt.com/docs/hooks), [plugin packaging](https://developers.openai.com/plugins/build/plugins).

Support development on [Ko-fi](https://ko-fi.com/L4V82BSVYF) or [Buy Me a Coffee](https://buymeacoffee.com/fatgeek).

Unofficial community project; not affiliated with or endorsed by OpenAI or Anthropic.
