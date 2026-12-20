# Platform adapter

This is the renderer's boundary for native filesystem, storage, dialogs, logging,
and lifecycle operations. Keep Electron imports in the host, not in UI/domain code.
The preload bridge also supplies the read-only `appEnvironment` metadata.

Operations are asynchronous and reject with `Error` objects carrying native `code`
values. Binary reads return `ArrayBuffer`; writes accept binary buffers. Directory
entries expose `entry`, `path`, and `type`. Relative filesystem paths resolve
against the application's content directory, with no extension-specific routing.
Use `appEnvironment.paths.extensions` or `getExtensionDirectory()` for extension
files. The single `/extensions` browser mount maps to that selected native root.
Mounted URLs are distinct from native filesystem paths; `MountedDirectory` keeps
the two addresses together for directory-relative operations.

Prefer intent-level operations over generic dialogs. `chooseProject`,
`chooseProjectSaveLocation`, and `chooseInputFile` let each host decide how a user
picks files: Electron uses native dialogs, while the web host lists projects from
the server's project folders and picks input files on the browser's device.
Capability getters describe what the current client may do, so UI can hide
actions the host cannot perform:

- `canInstallLocalPackages`: install extension packages from local files.
- `canOpenFilesExternally`: `sysopen()` files and folders in system applications.
- `canLaunchExternalEditors`: launch and locate editors such as Set Icon Editor.
- `canRunCardReader`: read card images with the mtgrr card reader
  (`cardReaderOpen()`, `cardReaderRead()`, `cardReaderClose()`).
- `canQuit`: quit on request (Exit menu item, Quit button).
- `canDelayClose`: keep the window open after a close request until pending saves
  finish. Without it, the close handler runs synchronously and returns `true` to
  ask the user to confirm leaving while saves are still pending.

Generic dialogs reject with `UNSUPPORTED` on hosts without native filesystem
browsing.
