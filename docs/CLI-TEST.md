# remotehost terminal test

Use this checklist when back at the computer. Run Codex on remotehost through Windows Terminal's existing SSH alias. Use the [desktop checklist](GUI-TEST.md) for the Windows Codex client.

The existing remotehost workspace has completed this first-run sequence. To repeat a quick edit check now, ask for `again` to become `next`; the two existing awards should not announce again. The original sequence below describes an empty test workspace.

## 1. Start the isolated workspace

```bash
ssh remotehost
cd /home/me/ada-achievements-codex
./bin/ada prepare
codex --cd /home/me/ada-achievements-codex/art/cli-smoke
```

Accept the workspace trust prompt if shown. Open `/hooks`: there should be three Ada project hooks, for `SessionStart`, `PostToolUse`, and `SubagentStart`. Each command invokes `/home/me/ada-achievements-codex/bin/ada hook` with the smoke workspace's `progress.sqlite` path. Review and trust them through Codex's own UI.

Exit and run the same `codex --cd ...` command again so the session-start hook can run after trust. In CLI 0.169.0 the **Hello, World** notice appears when you submit the first prompt, rather than immediately on opening the terminal. A time-of-day achievement may also unlock. Codex controls the message's placement and appearance.

If the hooks do not appear, verify this workspace is trusted and that `codex features list` reports `hooks` enabled. Do not bypass hook trust. The normal account profile has not been changed by development preflight.

## 2. Trigger one edit

Ask:

> Use apply_patch to change sample.txt from before to after.

Expect a **First Draft** achievement message after the patch completes. Exit Codex and inspect:

```bash
./bin/ada trophies art/cli-smoke/progress.sqlite
```

Both Hello, World and First Draft should be unlocked. Start another fresh session in the same folder and ask for another edit, from `after` to `again`. Those two achievements must remain unlocked without another announcement. Additional sessions should increase the session counter.

For counters, timestamps, and adapter metadata:

```bash
./bin/ada trophies art/cli-smoke/progress.sqlite --json
```

## 3. Report the result

Record the Codex version, whether each message appeared, and whether progress survived reopening. If an award is missing, share the event field names and output shape with private values removed. Do not share transcripts, command arguments, credentials, or the whole account configuration.

The test database is separate from normal progress. The December 3 verification below has already earned Hello, World and First Draft in it; subsequent sessions will preserve those awards without repeating their notices. Keep it for diagnosis; `prepare` preserves it. To stop this test, exit its Codex session. These hooks apply only to the test workspace.

## Checked before handoff

- CLI unit/integration tests, including twelve simultaneous hook processes.
- Shared catalog rules through the Node test runner (`cli/catalog.test.mjs`).
- Local installation in a temporary `CODEX_HOME`, without copying account credentials or history.
- Fresh app-server discovery of the installed `ada-achievements-codex:achievements` skill and three plugin hooks, plus the three prepared project hooks. Hooks remain untrusted until a human reviews them.

Initial preflight used no model turns. The Windows launcher and standalone popup are covered in the [Windows checks](GUI-TEST.md#windows-local-runtime-checks). Shell-based edits and hosted web searches are not reliably observable as file/search achievements.

## Live terminal result — December 3, 2026

Passed on Codex CLI 0.169.0 in a separate remotehost terminal. Windows computer control was unavailable in this chat, so the owner's Windows terminal was left untouched.

- Reviewed and trusted exactly the three Ada project hooks through the native hook UI.
- First prompt displayed Hello, World; a real `apply_patch` from `before` to `after` displayed the first-edit award.
- Quit and started a fresh session; another real patch from `after` to `again` displayed no duplicate unlock notices.
- Trophy data reopened with two sessions, two edits, two unlocks, 20 points, and unchanged original unlock timestamps.
- Test terminal processes were closed. No runtime fix was needed. The sample now contains `again`.

The remotehost CLI notice and patch-output paths are verified. The appearance in the owner's Windows window, badge rendering, sound, and shell-completion variants remain outside this live check.

## Live shell result — December 3, 2026

Tested an isolated `npm test` failure, a readiness-file edit, and an identical successful retry on CLI 0.169.0. The commands exited 1 and 0, but their `PostToolUse` events supplied only output text, without exit status. A fixed-output command exiting 7 confirmed that the hook receives the same plain output that a successful command could print. The alternate shell mode also omitted exit status.

The tracker skips these shell events. It does not treat printed exit-code headers, passing TAP output, or an empty output as proof of success. Structured host results with an explicit exit code remain supported. The upstream [Codex execution implementation](https://github.com/openai/codex/blob/main/codex-rs/core/src/tools/context.rs) likewise returns output text separately from the model-facing status metadata.

Shell Collector, Green Light, Comeback Kid, and other shell-based awards cannot be verified through the current native hook payload. Session and file-edit tracking remain operational. A new regression test covers this boundary; no shell command rewriting or transcript-based award inference was introduced.

Temporary diagnostics recorded field shapes and a fixed nonsecret probe only. The extra diagnostic hook was removed, the original hook configuration restored byte-for-byte, and the test terminals closed. The compatibility check used a separate process without restarting the shared daemon or changing account-wide feature settings.

## Windows adapter boundary

Reuse `hooks/catalog.ts` for rules, the transactional `cli/store.mjs` for progress, and `cli/events.mjs` for supported event mapping. `bin/ada trophies --json` supplies IDs, tiers, unlock timestamps, and aura/ring badge paths. The approved cobalt color is `#4F6BFF`; badge tier metals stay unchanged. `promo/UnlockDemo.jsx` and `art/paper-automata/approved-design.json` preserve the approved popup reference.

Windows-local Codex uses the `commandWindows` hooks with `bin/ada.cmd`. The standalone `bin/ada-popup.ps1` provides badge styling and sound for Windows-local and remotehost trophy cases.
