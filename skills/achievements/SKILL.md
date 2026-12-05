---
name: achievements
description: Show saved local Codex achievements and points, or open a visual trophy case when asked.
---

Run `bin/ada trophies` (Linux) or `bin\ada.cmd trophies` (Windows-local) from this plugin's root, two directories above this skill folder. Resolve the full script path from this SKILL.md location rather than assuming the current working directory. Report its output without changing the database or awarding achievements manually.

For machine-readable output add `--json` to the trophy command. If the user is testing the isolated workspace created by `bin/ada prepare`, pass that workspace's `progress.sqlite` path; its test progress is separate from normal progress.

When the user asks for a visual trophy case or GUI, run `bin/ada case` (Linux) or `bin\ada.cmd case` (Windows-local) from the plugin root. It writes a private, self-contained HTML snapshot and opens the desktop browser when available. Add `--no-open` on remote/headless machines; use the host’s existing approved private preview facility to provide a browser link when available, following its local instructions. Otherwise report the saved file path so the user can open or copy it to their own computer. Regenerate to update it. `--output file.html` selects a different export destination; an existing unrelated file is never replaced. Pass an explicitly selected test database when viewing isolated test progress. Do not publish personal progress to the public site or repository.

Terminal hook notices use Codex's own styling. The optional Windows companion provides illustrated popups and sound; see the README. Personal ChatGPT accent matching is not implemented.
