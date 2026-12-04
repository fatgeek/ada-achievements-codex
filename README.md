# Ada's Achievements for Codex

Earn Codex achievements and inspect your saved trophy case. The hook adapter runs on Linux and Windows. An optional Windows companion displays the Paper Automata popup and unlock chime.

Ada is named for [Ada Lovelace](https://en.wikipedia.org/wiki/Ada_Lovelace), the mathematician who published an algorithm for Charles Babbage’s proposed Analytical Engine in 1843.

The terminal adapter reuses the original 50-achievement catalog, with Codex names for `AGENTS.md`, settings, plugins, and custom prompts. It handles session starts and resumes, file patches, subagent launches, and observable local tool calls. Shell-based awards require structured exit status, which the tested Codex CLI does not provide to hooks.

Unlocks appear through Codex's native hook messages. The trophy listing uses cobalt blue (`#4F6BFF`) when the terminal supports color. The companion uses the same cobalt for its border, points, and unlock heading. Badge tiers keep their metallic colors.

<img src="art/paper-automata/badges/aura/code.png" width="180" alt="Paper Automata First Draft badge with a bronze aura"> <img src="art/paper-automata/badges/ring/code.png" width="180" alt="The same badge in a bronze medal ring">

## Try it in a Linux terminal

Requires Codex CLI with lifecycle hooks and Node 22.13+. The launcher uses `node` on `PATH`, or the executable selected by `ADA_NODE`. No new runtime packages are required.

```bash
cd ada-achievements-codex
./bin/ada prepare
codex --cd ada-achievements-codex/art/cli-smoke
```

Review the three Ada commands in `/hooks`, trust them, and start a fresh session in that folder. In an empty test workspace, ask Codex to use `apply_patch` to change `sample.txt` from `before` to `after`; this should unlock **First Draft**. See [the test checklist and recorded results](docs/CLI-TEST.md) before repeating a test in an existing workspace.

Read the isolated test progress:

```bash
./bin/ada trophies art/cli-smoke/progress.sqlite
```

Re-running `prepare` preserves the sample file and progress. It refuses to overwrite a hook file you have modified.

## Try it on Windows

For **Windows Codex connected to a Linux host**, keep the Linux launcher on that host and follow the [desktop test checklist](docs/GUI-TEST.md). The Windows companion can read the same trophy case through your SSH configuration.

For a **Windows-local Codex runtime**, use a local copy of this source and Node 22.13+ on PATH. From PowerShell:

```powershell
.\bin\ada.cmd prepare
codex --cd .\art\cli-smoke
```

Review the three hooks and start a fresh chat in the test directory. Use the file-edit prompt above, then run:

```powershell
.\bin\ada.cmd trophies .\art\cli-smoke\progress.sqlite
```

Use `commandWindows` for the `cmd.exe` override. No Bash or WSL is needed. Local plugin installation uses the same marketplace commands below with an absolute Windows checkout path.

### Windows badge popup and chime

Run the companion in a Windows PowerShell window from the local source copy:

```powershell
powershell.exe -NoProfile -STA -File .\bin\ada-popup.ps1
powershell.exe -NoProfile -STA -File .\bin\ada-popup.ps1 -SshHost myserver -RemotePath '/home/me/ada-achievements-codex/bin/ada'
```

Use the first command when hooks run on Windows and the second for a remote Linux host. Supply both remote parameters; neither has a default. Add `-Database` with the matching local or remote database path to watch a smoke test. Start the companion before earning an achievement. It checks committed unlocks every ten seconds, displays each new badge once while running, and leaves earlier unlocks in the trophy case. Press Ctrl+C to stop it. Remote mode uses your existing SSH configuration. The remote launcher also needs a supported Node runtime on PATH or selected by its environment.

Use `-BadgeStyle ring` for ring art, `-BadgeDir <folder>` for custom `aura/<id>.png` or `ring/<id>.png` files, and `-Mute` to turn the original chime off. Missing or unreadable custom art falls back to the approved badge, then to a star. Add `-Preview` to show one sample card without earning anything.

Codex displays native `systemMessage` notices with its own styling. The companion owns the cobalt popup and chime. Personal ChatGPT accent access remains unverified.

### Demo

[Watch the 16-second demo](docs/ada-achievements-unlock.mp4) for the Windows companion popup and original chime. To export [the composition](promo/UnlockDemo.jsx) on a Windows GPU with Chrome installed, run these commands from `promo`:

```powershell
npm ci
npm run render -- --concurrency=2 --gl=angle --color-space=bt709 --hardware-acceleration=required --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
```

The export is `promo/out/ada-achievements-unlock.mp4`. The player bundle can also be built with `npm run player` on Bash.

The [local landing page](promo/site/ADAPTING.md) reuses the original site's layout with Paper Automata artwork, cobalt highlights, the full badge gallery and this verified video. From `promo`, run `npm ci` and `npm run site` to build `promo/out/site/`. No site is deployed automatically. See the adaptation guide for its checks and customization points.

## Local plugin installation

After the isolated test, install from this checkout to track ordinary terminal sessions:

```bash
codex plugin marketplace add .
codex plugin add ada-achievements-codex@ada-local
```

Restart Codex, review the three plugin hooks with `/hooks`, and restart once more to test the session-start event. The bundled `achievements` skill can read the trophy case when asked. From the shell:

```bash
./bin/ada trophies
./bin/ada trophies --json
```

The package uses `.codex-plugin/plugin.json` for compatibility with CLI 0.169.0. Its hook loader skips hooks declared through the newer portable root manifest format. Local installation copies a snapshot; source edits require a reinstall/version update before retesting the installed package.

## Progress and privacy

Normal progress lives at `~/.local/share/ada-achievements-codex/progress.sqlite`, shared by the hooks and trophy command. The smoke test passes a separate database path. SQLite transactions preserve concurrent updates, and tool-call IDs prevent duplicate awards.

Earned awards and totals are retained. Session details and callback IDs expire after 90 days without activity; resuming a session refreshes its activity before cleanup. A callback re-delivered after its session has expired can be counted again. Existing databases receive a 90-day grace period when activity tracking is added.

The database stores counters, unlock times, session/tool identifiers, file extensions, SSH hostnames, and hashes of failed commands for retry detection. Command text, patches, tool output, and transcripts are not saved. The hook and trophy commands make no network calls. The opt-in remote companion reads trophy data over SSH. Errors leave existing progress intact and return an informational message without blocking the user's tool.

## Current limits

- The 50 catalog entries are retained, but some milestones lack a reliable Codex event: hosted web search, artifact publishing, memory, skill use, shell-based file reads, and background work. Full Stack and Completionist consequently remain out of reach through the currently supported events alone.
- Codex CLI 0.169.0 sends shell hooks plain command output without an exit code. Shell Collector, Green Light, Comeback Kid, and other shell-based milestones therefore remain locked in this client. The alternate shell mode has the same limitation. See [the live shell check](docs/CLI-TEST.md#live-shell-result--december-3-2026).
- Shell awards require structured completion status; printed status lines or passing-test text are not proof of success. Patch awards require a recognized successful completion.
- The companion only displays unlocks earned after it starts. The trophy case holds all saved progress.
- The shared catalog is in `hooks/catalog.ts`; Codex loads `cli/hooks.json`. This package contains no Claude installer or runtime entrypoints. The inherited screenshots depict Claude and are not evidence of Codex UI behavior. The demo source is in `promo/`.

## Checks

```bash
node --experimental-strip-types --disable-warning=ExperimentalWarning --test cli/cli.test.mjs cli/catalog.test.mjs

# With PowerShell available; mocks the data sources and opens no popup:
pwsh -NoProfile -File cli/popup.test.ps1
```

The tests cover the shared achievement rules, persistence, concurrency, duplicate delivery, failures, corruption preservation, event mapping, packaging isolation, and test preparation. No Claude installation is needed. Live notices, real patch awards, persistence, and duplicate suppression passed in a Linux terminal on CLI 0.169.0. See the [Linux result](docs/CLI-TEST.md#live-terminal-result--december-3-2026) and the [Windows runtime and desktop checks](docs/GUI-TEST.md).

Based on [Ada's Achievements for Claude](https://github.com/fatgeek/ada-achievements-claude), under the included MIT license. Badge tooling and the existing rings/auras are retained; custom badge generation still uses `tools/make_badges.py`. The Codex art is in `art/paper-automata/badges/` and the README demo source is in `promo/`.

Hook behavior and installation references: [Codex hooks](https://learn.chatgpt.com/docs/hooks), [plugin packaging](https://developers.openai.com/plugins/build/plugins). Hook-bearing plugins currently require manual distribution and are not eligible for the public OpenAI plugin directory; a public GitHub source repository is a separate decision.

Unofficial community project; not affiliated with or endorsed by OpenAI or Anthropic.
