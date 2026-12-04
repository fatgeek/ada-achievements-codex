# Windows desktop test

Prepare an isolated workspace on the host where Codex executes: `./bin/ada prepare` on Linux or `.\bin\ada.cmd prepare` on Windows. The host needs Node22.13+ on PATH, or ADA_NODE selecting a compatible executable. Open the printed smoke-test folder in Windows Codex; use your own remote connection if execution is on Linux. Progress is separate from normal use.

The live desktop-backed edit and persistence test is complete. The sample now contains `done`; preserve its earned progress. The sequence below documents the first-run procedure, rather than a request to reset or repeat the existing test.

1. Open the prepared folder locally or through your existing remote project connection. Accept workspace trust if requested.
2. Review and trust its three hooks: `SessionStart`, `PostToolUse`, and `SubagentStart`. Use the supported hook-review menu; the tested setup used CLI `/hooks` on the executing host when the desktop had no review control. Each command selects the prepared workspace’s own database. Do not bypass trust.
3. Start a fresh task after trusting the hooks.
4. Ask: **Use apply_patch to change only sample.txt from before to after.**
5. Check whether Hello, World and First Draft appear as native hook messages. On the tested CLI, the session notice arrives with the first submitted prompt.

This checks native message delivery in the desktop app. The optional [Windows companion](../README.md#windows-popup-and-chime) is a separate process and provides the custom Paper Automata popup and chime.

From the executing host’s shell, verify saved progress:

```bash
cd ada-achievements-codex
./bin/ada trophies art/cli-smoke/progress.sqlite
```

Expect at least Hello, World and First Draft, worth 20 points together. Time-of-day awards may also unlock. In a second fresh chat, ask Codex to use apply_patch to change `after` to `done`. This should preserve those awards and their original timestamps without announcing them again.

Record the desktop version, whether each message appeared, and the trophy result. No transcript or account configuration is needed. Keep the test database for diagnosis.

The original success-based shell awards were unavailable in this test because hook events omit exit status. Version 0.2.0 counts completed shell calls and replaces the unobservable rules; see [the shell result](CLI-TEST.md#live-shell-result--december-3-2026). The CLI and desktop appearance are separate checks.

## Windows-local runtime checks

On Windows with Node 24.22.0 and Codex CLI 0.169.0, all 19 adapter tests passed. Installation from the local marketplace passed in an isolated profile. The app server selected all three `commandWindows` definitions and reported them as untrusted pending review. A separate `cmd.exe` harness drove the same Windows overrides with hook fixtures, verified the two expected unlocks, reopened SQLite, checked that a second edit did not repeat the awards, and confirmed plain shell output earned no shell achievement. It also exercised the packaged `PLUGIN_ROOT` command at a path containing spaces.

The WPF popup rendered in aura and ring styles, including the built-in fallback for a missing custom badge. The ring preview read its trophy data through the configured SSH connection. The chime playback call completed and the mute preview passed. The live playback check below verifies both modes with newly earned awards.

These runtime checks use isolated fixture events. The desktop test above checks live notices and a real edit on the Linux backend.

## Live desktop result

The Windows desktop package was OpenAI.Codex 26.1123.12889.0. The two desktop-created chats identified their executing backend as Codex Desktop 0.171.0 on Linux; the standalone Linux CLI separately reports 0.169.0.

After the owner reviewed and trusted all three project hooks through the terminal hook menu, the first desktop chat used `apply_patch` to change `before` to `after`. The database recorded Hello, World, First Draft, and the session-resume award, for 30 points total. The second desktop chat changed `after` to `done`. Reopening the database showed two edits and the same three awards with unchanged original unlock timestamps; no duplicate award was recorded.

The sample and database have been independently read back on the executing Linux host. No reset or repeat edit is needed. Screenshots of the saved first test chat showed neither Hello, World nor First Draft in the conversation or in the expanded activity shown. Live notice display was not captured. The saved trophy case and the companion remain the verified ways to see earned awards on this setup.

## Live Windows companion and demo

The companion watched the separate Linux terminal trophy case over SSH. A real Codex patch earned **Plugin Maker**, which displayed the aura badge and played the original chime. Windows registered audio activity for the companion process, and the desktop operator heard it. A separate patch earned **Polyglot** while `-Mute` was on. The ring badge appeared with no companion audio activity. The completed desktop fixture and database retained their original bytes.

The [README demo](ada-achievements-unlock.mp4) was rendered on Windows with NVIDIA NVENC and inspected across six frames. It is 16 seconds at 1280×720 and 30 fps with BT.709 color and AAC stereo. The original chime is in the audio track at 5.067 seconds.
