# Badge guide

All 50 badges have an unlock path through Codex hooks. File milestones count file paths in successful `apply_patch` results; shell-written files do not produce patch events. Each file in a multi-file patch counts once for that call. Repeated edits count again; these are edit counts, not distinct-file counts.

Shell milestones count completed tool calls, including failed commands. They do not claim a test passed or a push succeeded. Pending commands, denied tools and duplicate callbacks do not count. Plans and questions use the local `update_plan` and `request_user_input` tools; MCP and subagent milestones require those supported features to be configured and enabled.

The end-to-end reachability test sends supported hook envelopes into an empty database and earns every badge, including Completionist, without inserting counters or unlocks. Its clock advances to test the time milestones; it is not a record of 100 days of live use.

## Current catalog

| Tier | Badge | Earn it by |
| --- | --- | --- |
| Bronze | Hello, World | Started your first session. |
| Bronze | First Draft | Edited your first file. |
| Bronze | Key Keeper | Edited an .env.example or .env.sample file. |
| Bronze | Déjà Vu | Picked up a forked or resumed chat. |
| Bronze | Delegator | Sent out your first subagent. |
| Bronze | Gallery Opening | Edited your first HTML file. |
| Bronze | Pack It Up | Edited a package manifest. |
| Bronze | Detail Detective | Edited your first JSON file. |
| Bronze | Plan Ahead | Presented your first plan. |
| Bronze | Twenty Questions | Asked you a question. |
| Bronze | Request Line | Edited an .http or .rest request file. |
| Bronze | Seal of Approval | Edited a LICENSE or LICENCE file. |
| Bronze | Care Package | Edited a CHANGELOG file. |
| Bronze | Toolbox | Edited a shell or PowerShell script. |
| Bronze | Skill Smith | Edited a SKILL.md file. |
| Bronze | Plugin Maker | Edited a Codex plugin file. |
| Bronze | Paper Trail | Edited a NOTES.md or MEMORY.md file. |
| Bronze | Voice Notes | Edited a transcript.md file. |
| Bronze | Vector Artist | Edited your first SVG file. |
| Bronze | Caption This | Edited an SRT or VTT caption file. |
| Bronze | Plugged In | Used your first MCP tool. |
| Bronze | Ground Rules | Edited your first AGENTS.md. |
| Bronze | Tinkerer | Edited .codex/config.toml. |
| Bronze | Shortcut | Edited a custom Codex prompt file. |
| Bronze | Branching Out | Edited a file under .codex/worktrees/. |
| Bronze | Automation Station | Edited a GitHub Actions workflow. |
| Bronze | Test Builder | Edited an automated test file. |
| Bronze | Container Craft | Edited a Dockerfile or Compose file. |
| Silver | Shell Collector | Completed 100 shell tool calls, regardless of exit status. |
| Silver | Prolific | Made 500 file edits. |
| Silver | Regular | Started 50 sessions. |
| Silver | Swarm | Ran 5 subagents in one session. |
| Silver | Curator | Made 25 HTML file edits. |
| Silver | Globetrotter | Edited 10 kinds of file. |
| Silver | Night Owl | Started a session between midnight and 5am. |
| Silver | Early Bird | Started a session between 5 and 7am. |
| Silver | Weekend Warrior | Worked on a weekend. |
| Silver | Polyglot | Edited 5 kinds of file. |
| Silver | Bookworm | Made 50 Markdown file edits. |
| Silver | Marathon | Made 200 tool calls in one session. |
| Silver | Comeback Kid | Picked up 10 resumed or forked chats. |
| Gold | Thousand Commands | Completed 1,000 shell tool calls, regardless of exit status. |
| Gold | Centurion | Started 100 sessions. |
| Gold | Week Streak | Worked seven days in a row. |
| Gold | Iron Streak | Worked 30 days in a row. |
| Gold | Studio Mogul | Made 100 HTML, CSS, SVG or caption file edits. |
| Gold | Full Stack | Edited markup, styles, code, data and Markdown in one session. |
| Gold | Shipyard | Made 50 package manifest or CHANGELOG edits. |
| Legendary | Centennial | Worked 100 days in a row. |
| Legendary | Completionist | Unlocked every other achievement. |

## File categories

Full Stack needs all five in one session: markup (`html`, `htm`, `svg`), styles (`css`, `scss`, `sass`), code (`js`, `jsx`, `ts`, `tsx`, `py`, `rs`, `go`, `java`, `cs`, `rb`), data (`json`, `yaml`, `yml`, `toml`, `xml`), and Markdown (`md`, `mdx`). One multi-file patch can cover them.

Package manifests are `package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`, `Gemfile` or `composer.json`. Test Builder recognizes files under `test/`, `tests/` or `__tests__/`, or names with a `test`/`spec` segment such as `test_api.py` or `panel.spec.ts`. Container Craft recognizes Dockerfile variants and Docker Compose YAML files. Filename matching is case-insensitive; Codex-specific directory names keep their normal spelling.

Historical counters and unlocks remain in the database. Removed IDs do not count as replacement awards or satisfy Completionist. Existing successful-shell counts carry forward into completed-call counts. Existing custom badge packs can add the current IDs with `tools/make_badges.py`; missing custom images fall back to the built-in Paper Automata art.

References: [Codex hook coverage](https://learn.chatgpt.com/docs/hooks#tool-coverage), [current catalog](../hooks/catalog.ts), [reachability test](../cli/reachability.test.mjs).
