# Visual trophy case

The visual trophy case reads the same progress as `ada trophies --json`. It does not write to SQLite, award achievements or change tracking. It exports a browser page with earned badges, unlock dates, locked silhouettes, tier points and clickable badge details.

From a source checkout on Linux:

```sh
./bin/ada case
```

On Windows:

```powershell
.\bin\ada.cmd case
```

The default output is `~/.local/share/ada-achievements-codex/trophy-case.html` (on Windows, beneath `%USERPROFILE%`). The browser opens on a desktop; a headless host prints the saved path. Art, fonts and scripts are embedded, so copying this one file to another computer is enough. The page makes no network requests and can open directly from disk.

For the isolated test workspace or a custom export:

```sh
./bin/ada case art/cli-smoke/progress.sqlite --output my-case.html --no-open
```

Run the command again to update the snapshot. Refreshing the browser alone does not re-read progress. Existing Ada case exports can be regenerated; unrelated files, symbolic links and database files are refused as output destinations. Corrupt progress produces an error and leaves the previous page intact.

The exported page contains badge unlock information and dates. Keep it private; never add it to the public catalog or GitHub. Counts, session identifiers, source paths and database paths are not exported. A local review preview may use clearly labelled sample progress.

Windows browser opening still needs a native check after this Borg implementation. The existing popup/chime implementation is separate.
