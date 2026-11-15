# Card Magician Server

Runs Card Magician in a browser, including as an installable PWA, against
project folders on the host. See `src/platforms/HANDOFF.md` for the design.

## Quick start

```sh
npm run build:web                      # browser build into dist/web
npm run server -- share ~/CardProjects # share a project folder
npm run server -- start                # serves http://localhost:8787
```

On first start with no paired devices, the server prints a one-time pairing
link. Open it in the browser to pair. Create more codes with
`npm run server -- pair`.

| Command | Purpose |
|---|---|
| `start [--host] [--port]` | Run in the foreground |
| `pair` | Create a single-use code (10 minutes) |
| `devices` / `revoke <id>` | List or revoke paired devices (takes effect immediately) |
| `share <folder> [--name]` / `unshare <folder>` | Manage project folders (restart to apply) |

All commands accept `--data-dir`. The default data folder is
`~/.config/card-magician-server` (`%APPDATA%` on Windows,
`~/Library/Application Support` on macOS), or `CARD_MAGICIAN_SERVER_DATA`.

## Project folders

Shared folders are the server's project library. The browser lists every
`.cmproj` found up to two folders deep (skipping hidden folders and
`node_modules`) instead of browsing the server's filesystem. "Save as" asks for
a project name and saves to `<first project folder>/<name>/<name>.cmproj`.
Images, MSE sets, and other input files are chosen on the browser's device.
Installing local packages, opening files in system applications, launching
external editors, and quitting are not available in the browser. Closing a tab
while saves are pending asks for confirmation and finishes saving if you stay.

`config.json` in the data folder also supports `allowedHosts`, `publicUrl`,
`extensionsPath`, and `webPath`.

## Remote access with Tailscale

Keep the server on `127.0.0.1` and publish it privately:

```sh
tailscale serve --bg 8787
```

Add the machine's `*.ts.net` name to `allowedHosts` and set `publicUrl` to its
HTTPS address so pairing links use it. Use Tailscale Serve, not Funnel.

## Security model

- The app shell (`dist/web`) is public; it contains no user data.
- Every API call and mounted resource requires a paired device cookie
  (`HttpOnly`, `SameSite=Strict`, `Secure` over HTTPS). Only token hashes are
  stored in `devices.json`.
- Requests must use a recognized host name (blocks DNS rebinding).
  State-changing requests must also come from a recognized origin.
- `rpc/operations.js` is the complete list of remote operations. Every path is
  authorized by `access/PathPolicy.js`: project folders and the app data folder
  are writable, extensions are read-only, symlink escapes are rejected, and a
  project folder itself can never be removed.
- Mounted resources are served with `Content-Security-Policy: sandbox`.

## Known limitations

- Resource mounts (`/project`, ...) are per device, not per tab: two tabs on
  one device with different projects open will conflict.
- Binary files travel as base64 inside JSON.
- No administration UI, QR codes, sessions expiry, or audit log file yet; audit
  events go to the console.
- No stale-write detection: a browser save can overwrite a concurrent desktop edit.
