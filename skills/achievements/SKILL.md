---
name: achievements
description: Show the user's saved local Codex achievements, points, and trophy case when asked about achievement progress.
---

Run `bin/ada trophies` (Linux) or `bin\ada.cmd trophies` (Windows-local) from this plugin's root, two directories above this skill folder. Resolve the full script path from this SKILL.md location rather than assuming the current working directory. Report its output without changing the database or awarding achievements manually.

For machine-readable output add `--json` to the trophy command. If the user is testing the isolated workspace created by `bin/ada prepare`, pass that workspace's `progress.sqlite` path; its test progress is separate from normal progress.

Terminal hook notices use Codex's own warning/message UI. Custom popup layout, badge images, sound, and personal accent matching are not implemented by this terminal version.
