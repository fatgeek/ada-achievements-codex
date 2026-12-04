# Windows desktop test with remotehost

Use the Windows Codex desktop app with its existing remotehost connection. The test workspace is `/home/me/ada-achievements-codex/art/gui-smoke`. Its progress database is separate from the terminal test and starts empty.

1. Select that remotehost folder in the desktop app and accept workspace trust if requested.
2. Review and trust its three project hooks: `SessionStart`, `PostToolUse`, and `SubagentStart`. Each invokes `/home/me/ada-achievements-codex/bin/ada hook` with `/home/me/ada-achievements-codex/art/gui-smoke/progress.sqlite`.
3. Start a fresh task after trusting the hooks.
4. Ask: **Use apply_patch to change only sample.txt from before to after.**
5. Check whether Hello, World and First Draft appear as native hook messages. On the tested CLI, the session notice arrives with the first submitted prompt.

This checks message delivery in the desktop app. The custom Paper Automata popup and chime still need a Windows presentation adapter. Native hook messages use the host's own styling.

From a remotehost shell, verify saved progress:

```bash
cd /home/me/ada-achievements-codex
./bin/ada trophies art/gui-smoke/progress.sqlite
```

Expect at least Hello, World and First Draft, worth 20 points together. Time-of-day awards may also unlock. A second edit in another task should preserve those awards without announcing them again.

Record the desktop version, whether each message appeared, and the trophy result. No transcript or account configuration is needed. Keep the test database for diagnosis.

Shell-based awards remain unavailable in the tested Codex CLI because its hook events omit exit status; see [the shell result](CLI-TEST.md#live-shell-result--december-3-2026). The CLI and desktop appearance are separate checks.
