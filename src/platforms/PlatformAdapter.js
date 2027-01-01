/**
 * One entry returned by a directory listing.
 *
 * @typedef {object} DirectoryEntry
 * @property {string} entry
 *   Path relative to the requested directory, using forward slashes.
 * @property {string} path
 *   Entry path including the requested directory, using forward slashes.
 * @property {'DIRECTORY' | 'FILE'} type
 *   Directories use DIRECTORY; other entries, including symlinks, use FILE.
 */

/**
 * Metadata for a filesystem entry. The host follows symbolic links.
 *
 * @typedef {object} FileStats
 * @property {boolean} isFile Whether the target is a regular file.
 * @property {boolean} isDirectory Whether the target is a directory.
 * @property {number} size Size in bytes.
 * @property {number} createdAt Creation time in milliseconds since the Unix epoch.
 * @property {number} modifiedAt Modification time in milliseconds since the Unix epoch.
 */

/**
 * Disk space used by a file or by every file inside a directory.
 *
 * @typedef {object} DiskUsage
 * @property {number} size Total size in bytes.
 * @property {number} fileCount Number of files counted.
 */

/**
 * Syntactic path components parsed using the host platform's path rules.
 *
 * @typedef {object} PathParts
 * @property {string} parentPath Parent directory, or an empty string for a bare name.
 * @property {string} filename Final path component, including its extension.
 * @property {string} stem Final path component without its last extension.
 * @property {string} extension Last extension including its dot, or an empty string.
 */

/**
 * An image file found by scanning a folder.
 *
 * @typedef {object} ScannedImage
 * @property {string} path Path relative to the scanned folder, using forward slashes.
 * @property {number} size Size in bytes.
 * @property {number} modifiedAt Modification time in milliseconds since the Unix epoch.
 */

/**
 * A named group of file extensions displayed in a native file dialog.
 *
 * @typedef {object} FileDialogFilter
 * @property {string} name User-facing label for the group.
 * @property {string[]} extensions Extensions without dots, or '*' for all files.
 */

/**
 * Options controlling directory enumeration.
 *
 * @typedef {object} DirectoryReadOptions
 * @property {boolean} [recursive=false] Whether to include descendants.
 */

/**
 * A JSON-compatible value stored in the current application's persistent storage.
 * Objects and arrays must not contain cycles, functions, or undefined values.
 *
 * @typedef {null | boolean | number | string | StoredDataValue[] |
 *     Object<string, StoredDataValue>} StoredDataValue
 */

/**
 * A file-watch failure serialized across the host boundary.
 *
 * @typedef {object} PlatformFileWatchError
 * @property {string} message Host error message.
 * @property {string} [code] Host error code when available.
 */

/**
 * Notification from a watch registered with startFileWatch().
 *
 * @typedef {object} PlatformFileChangeEvent
 * @property {string} id Identifier supplied when the watch was registered.
 * @property {'change' | 'delete' | 'error'} type Kind of notification.
 * @property {string} path Absolute path of the watched file.
 * @property {PlatformFileWatchError} [error] Failure details for error notifications.
 */

/**
 * Handles a close request. The host does not await the callback's return value.
 * Arrange pending work before explicitly terminating the application.
 *
 * @callback PlatformCloseHandler
 * @returns {boolean|void} When the host cannot delay closing, true asks the user
 *   to confirm leaving; hosts that can delay closing ignore the result.
 */

/**
 * Handles a notification from any watch owned by the current renderer.
 *
 * @callback PlatformFileChangeHandler
 * @param {PlatformFileChangeEvent} event Notification including the watch identifier.
 * @returns {void}
 */

/**
 * Handles a file-open request delivered by the operating system or launch arguments.
 *
 * @callback PlatformOpenFileHandler
 * @param {string} filePath Absolute path requested by the host.
 * @returns {void}
 */

/**
 * A registry response. Status 304 means the cached entity tag is still current
 * and carries no data.
 *
 * @typedef {object} RegistryResponse
 * @property {200 | 304} status HTTP status.
 * @property {string | null} [etag] Entity tag for status 200 responses.
 * @property {any} [data] Parsed JSON body for status 200 responses.
 */

/**
 * One extension found in the extensions folder.
 *
 * @typedef {object} InstalledExtension
 * @property {string} id Extension identifier.
 * @property {string} type Extension kind: game, cardpart, template or exporter.
 * @property {string} version Version declared by the manifest.
 * @property {object} metadata Parsed manifest.
 */

/**
 * Result of scanning the extensions folder.
 *
 * @typedef {object} InstalledExtensionInventory
 * @property {InstalledExtension[]} extensions Extensions with readable manifests.
 * @property {string[]} warnings Messages for manifests that could not be read.
 */

/**
 * Persisted configuration for the embedded remote design server.
 *
 * @typedef {object} RemoteServerConfig
 * @property {string} host Network interface address to bind.
 * @property {number} port TCP port to listen on.
 * @property {string} publicUrl Optional public base URL for pairing links.
 * @property {boolean} tailscaleEnabled Whether to publish through Tailscale Serve.
 * @property {string} tailscalePath Absolute path to the Tailscale executable.
 */

/**
 * Live status and configuration of the embedded remote design server.
 *
 * @typedef {object} RemoteServerStatus
 * @property {boolean} running True while the server is listening.
 * @property {string} url Active base URL, or empty when stopped.
 * @property {boolean} tailscaleActive True when published via Tailscale Serve.
 * @property {RemoteServerConfig} config Persisted server configuration.
 */

/**
 * Single-use pairing invitation generated by the remote design server.
 *
 * @typedef {object} RemotePairingCode
 * @property {string} code Pairing code string.
 * @property {string} url Full pairing URL suitable for a QR code.
 * @property {string} expiresAt ISO-8601 expiration timestamp.
 */

/**
 * Defines the renderer's host services for extension and application code.
 * CardMagicianGame.platform exposes the active host implementation. Subclasses
 * implement every operation; these base stubs throw synchronously if called.
 *
 * Filesystem operations resolve relative paths against appEnvironment.paths.content.
 * Path joining and parsing are purely syntactic and do not check existence.
 * Host operation failures reject their promises with an Error whose code may
 * identify the native failure. Event subscriptions and renderer-local operations
 * return synchronously unless their method contract states otherwise.
 *
 * @abstract
 */
export default class PlatformAdapter {
    checkApplicationUpdate() {}

    /**
     * Appends one formatted log entry to the current application's app.log.
     *
     * @abstract
     * @param {string} level Log severity label.
     * @param {string} message Main message, including any caller-supplied context.
     * @param {any[]} args Additional values serialized as diagnostic details.
     * @returns {Promise<void>} Resolves after the entry is appended.
     * @throws {Error} Rejects if the log file cannot be written.
     */
    debugLog(level, message, args) {
        throw new Error('debugLog must be implemented');
    }

    /**
     * Opens an HTTP or HTTPS URL in the system's default browser.
     *
     * @abstract
     * @param {string} url Absolute web URL to open.
     * @returns {Promise<void>} Resolves when the host accepts the open request.
     * @throws {Error} Rejects for an invalid/unsupported URL or a launch failure.
     */
    openUrl(url) {
        throw new Error('openUrl must be implemented');
    }

    /**
     * Sends a GET request to the extension registry.
     *
     * @abstract
     * @param {string} endpoint Registry path beginning with /v1/extensions.
     * @param {string} [etag] Cached entity tag sent as If-None-Match.
     * @returns {Promise<RegistryResponse>} Resolves with the parsed response.
     * @throws {Error} Rejects for an invalid endpoint, a non-OK status whose code is
     *   REGISTRY_<status>, an oversized response, or a network failure.
     */
    registryRequest(endpoint, etag) {
        throw new Error('registryRequest must be implemented');
    }

    /**
     * Lists the extensions installed in the extensions folder.
     *
     * @abstract
     * @returns {Promise<InstalledExtensionInventory>} Resolves with the installed
     *   extensions and warnings for manifests that could not be read.
     */
    getInstalledExtensions() {
        throw new Error('getInstalledExtensions must be implemented');
    }

    /**
     * Downloads, verifies and installs one published registry release,
     * replacing any installed copy of the same extension.
     *
     * @abstract
     * @param {string} id Extension identifier.
     * @param {string} type Extension kind: game, cardpart, template or exporter.
     * @param {string} version Exact published version to install.
     * @returns {Promise<{id: string, version: string}>} Resolves after installation.
     * @throws {Error} Rejects when another extension operation is in progress, the
     *   release is unavailable or incompatible, or the package fails validation.
     */
    installRegistryExtension(id, type, version) {
        throw new Error('installRegistryExtension must be implemented');
    }

    /**
     * Removes one installed extension from the extensions folder.
     *
     * @abstract
     * @param {string} id Extension identifier.
     * @param {string} type Extension kind: game, cardpart, template or exporter.
     * @returns {Promise<void>} Resolves after the extension is removed.
     * @throws {Error} Rejects when another extension operation is in progress or
     *   the installed manifest does not match the identifier.
     */
    uninstallRegistryExtension(id, type) {
        throw new Error('uninstallRegistryExtension must be implemented');
    }

    /**
     * Downloads one published registry release to a file without installing it.
     * The package passes the same size and integrity checks as an installation.
     *
     * @abstract
     * @param {string} id Extension identifier.
     * @param {string} version Exact published version to download.
     * @param {string} destination Absolute path of the package file to write.
     * @returns {Promise<void>} Resolves after the package file is written.
     * @throws {Error} Rejects for a relative destination, an unavailable release,
     *   a failed download or integrity check, or a write failure.
     */
    downloadRegistryExtension(id, version, destination) {
        throw new Error('downloadRegistryExtension must be implemented');
    }

    /**
     * Opens a file or directory with its system-associated application.
     *
     * @abstract
     * @param {string} path Absolute path, or a path relative to the content directory.
     * @returns {Promise<void>} Resolves when the host accepts the open request.
     * @throws {Error} Rejects if the system cannot open the target.
     */
    sysopen(path) {
        throw new Error('sysopen must be implemented');
    }

    /**
     * Launches a configured SVG editor with one literal filename argument.
     * The executable is launched directly without shell expansion. Completion does
     * not wait for the editor process to exit.
     *
     * @abstract
     * @param {string} executable Absolute path to the editor executable.
     * @param {string} filename
     *   SVG path, resolved against the content directory if relative.
     * @returns {Promise<void>} Resolves when the editor process has spawned.
     * @throws {Error} Rejects for a nonabsolute executable path or a launch failure.
     */
    openSvgEditor(executable, filename) {
        throw new Error('openSvgEditor must be implemented');
    }

    /**
     * Whether this client may install extension packages from local files.
     * Installed extensions run in every session, so hosts serving remote
     * clients may withhold this privilege.
     *
     * @abstract
     * @returns {boolean} True when local package installation is available.
     */
    get canInstallLocalPackages() {
        throw new Error('canInstallLocalPackages must be implemented');
    }

    /**
     * Whether sysopen() can open files and folders with the user's system
     * applications. Remote clients cannot reach applications on the host.
     *
     * @abstract
     * @returns {boolean} True when sysopen() is available.
     */
    get canOpenFilesExternally() {
        throw new Error('canOpenFilesExternally must be implemented');
    }

    /**
     * Whether openSvgEditor() can launch a configured editor executable, and
     * whether the user can locate such an executable on this host.
     *
     * @abstract
     * @returns {boolean} True when external editors can be launched.
     */
    get canLaunchExternalEditors() {
        throw new Error('canLaunchExternalEditors must be implemented');
    }

    /**
     * Whether this host can run the mtgrr command line card reader:
     * mtgrrVersion(), mtgrrDownloadModels(), cardReaderStart(),
     * cardReaderNext() and cardReaderClose().
     *
     * @abstract
     * @returns {boolean} True when the card reader is available.
     */
    get canRunCardReader() {
        throw new Error('canRunCardReader must be implemented');
    }

    /**
     * Runs `mtgrr version`.
     *
     * @abstract
     * @param {string} executable Absolute path of the mtgrr executable.
     * @returns {Promise<string>} The mtgrr and model versions it prints.
     * @throws {Error} Rejects for a nonabsolute path or when mtgrr fails.
     */
    mtgrrVersion(executable) {
        throw new Error('mtgrrVersion must be implemented');
    }

    /**
     * Runs `mtgrr models download`, which downloads the release models to
     * mtgrr's cache unless they are there already.
     *
     * @abstract
     * @param {string} executable Absolute path of the mtgrr executable.
     * @returns {Promise<string>} The folder holding the models.
     * @throws {Error} Rejects for a nonabsolute path or when mtgrr fails.
     */
    mtgrrDownloadModels(executable) {
        throw new Error('mtgrrDownloadModels must be implemented');
    }

    /**
     * Starts `mtgrr read` on card images, cutting out their art, replacing
     * any read already running. mtgrr downloads its models the first time.
     *
     * @abstract
     * @param {string} executable Absolute path of the mtgrr executable.
     * @param {string[]} imagePaths Absolute paths of PNG, JPEG or WebP images.
     * @param {{provider: string}} options The ONNX Runtime provider mtgrr
     *   uses: auto, webgpu, cpu, cuda or dml.
     * @returns {Promise<void>} Resolves when mtgrr has started.
     * @throws {Error} Rejects for a nonabsolute path or when mtgrr cannot start.
     */
    cardReaderStart(executable, imagePaths, options) {
        throw new Error('cardReaderStart must be implemented');
    }

    /**
     * The next card record the running read gives, in the order of its images.
     * An image mtgrr cannot read gives a record with `error`.
     *
     * @abstract
     * @returns {Promise<object|null>} The card record, with each art slot's cut
     *   as PNG bytes (`art[].png`), or null when every image has been read.
     * @throws {Error} Rejects when no read is running or mtgrr fails.
     */
    cardReaderNext() {
        throw new Error('cardReaderNext must be implemented');
    }

    /**
     * Stops the running read and removes its files. Does nothing when none
     * is running.
     *
     * @abstract
     * @returns {Promise<void>} Resolves when the read is stopped.
     */
    cardReaderClose() {
        throw new Error('cardReaderClose must be implemented');
    }

    /**
     * Whether terminateApp() can close the application on the user's request.
     * Browser tabs cannot reliably close themselves, so quit actions are hidden.
     *
     * @abstract
     * @returns {boolean} True when the application can quit itself.
     */
    get canQuit() {
        throw new Error('canQuit must be implemented');
    }

    /**
     * Whether the host keeps the window open after a close request until
     * terminateApp() is called, allowing pending work to finish first. Hosts that
     * cannot delay closing only let the close handler ask the user to confirm.
     *
     * @abstract
     * @returns {boolean} True when closing waits for terminateApp().
     */
    get canDelayClose() {
        throw new Error('canDelayClose must be implemented');
    }

    /**
     * Whether this host can manage the art library: scan, hash, and trash image
     * files in folders the user chooses anywhere on the host.
     *
     * @abstract
     * @returns {boolean} True when the art library is supported.
     */
    get canManageArtLibrary() {
        throw new Error('canManageArtLibrary must be implemented');
    }

    /**
     * Lists the image files inside a folder and its descendants. Entries whose
     * path contains a hidden (dot-prefixed) component are skipped, as are files
     * that disappear or cannot be inspected during the scan.
     *
     * @abstract
     * @param {string} folder Folder to scan.
     * @returns {Promise<ScannedImage[]>} Images found, in no particular order.
     * @throws {Error} Rejects if the folder is missing or cannot be read.
     */
    scanImageFolder(folder) {
        throw new Error('scanImageFolder must be implemented');
    }

    /**
     * Computes the SHA-256 hash of a file's contents.
     *
     * @abstract
     * @param {string} filename File to hash.
     * @returns {Promise<string>} Lowercase hexadecimal digest.
     * @throws {Error} Rejects if the file is missing or cannot be read.
     */
    hashFile(filename) {
        throw new Error('hashFile must be implemented');
    }

    /**
     * Makes target share source's storage on disk instead of holding its own copy:
     * a copy-on-write clone where the file system supports one, otherwise a hard
     * link. Target is replaced by rename, so a later write to either path never
     * changes the other.
     *
     * @abstract
     * @param {string} source Existing file whose contents target should have.
     * @param {string} target File to create or replace.
     * @param {string} hash Expected SHA-256 of source; nothing is shared on mismatch.
     * @returns {Promise<'clone'|'link'|'already'|null>} How target now shares
     *   source's storage, or null when it could not, leaving target untouched.
     * @throws {Error} Rejects if source cannot be read or target cannot be written.
     */
    shareFile(source, target, hash) {
        throw new Error('shareFile must be implemented');
    }

    /**
     * Moves a file or folder to the operating system's trash, where the user can
     * restore it.
     *
     * @abstract
     * @param {string} filename File or folder to move.
     * @returns {Promise<void>} Resolves when the item is in the trash.
     * @throws {Error} Rejects if the item is missing or cannot be trashed.
     */
    trashItem(filename) {
        throw new Error('trashItem must be implemented');
    }

    /**
     * Sends a request to an art source such as aether-index. Requests go
     * through the host because art sources do not allow cross-origin requests.
     *
     * @abstract
     * @param {string} url An http or https URL.
     * @param {{
     *     method?: string, body?: object|ArrayBuffer, contentType?: string
     * }} [options] The method (GET by default) and a body, sent as JSON unless a
     *     content type is given, which sends the body's bytes unchanged.
     * @returns {Promise<object>} The parsed JSON response.
     * @throws {Error} Rejects for other protocols, timeouts, oversized or
     *     non-JSON responses, and error statuses (code ART_SOURCE_HTTP).
     */
    requestArtSource(url, options) {
        throw new Error('requestArtSource must be implemented');
    }

    /**
     * Whether this host can run the embedded remote design web server.
     *
     * @abstract
     * @returns {boolean} True when hosting the remote server is supported.
     */
    get canHostRemoteServer() {
        throw new Error('canHostRemoteServer must be implemented');
    }

    /**
     * Whether this host supports desktop Git version control operations.
     *
     * @returns {boolean} True when version control is supported.
     */
    get canUseVersionControl() {
        return false;
    }

    /**
     * Whether this host supports desktop publishing integrations.
     *
     * @returns {boolean} True when publishing is supported.
     */
    get canPublish() {
        return false;
    }

    /**
     * Returns the current status and configuration of the remote design server.
     *
     * @abstract
     * @returns {Promise<RemoteServerStatus>} Current server status and settings.
     * @throws {Error} Rejects if remote hosting is unsupported or config fails to load.
     */
    getRemoteServerStatus() {
        throw new Error('getRemoteServerStatus must be implemented');
    }

    /**
     * Persists updates to the remote design server configuration.
     *
     * @abstract
     * @param {Partial<RemoteServerConfig>} changes Fields to update.
     * @returns {Promise<RemoteServerConfig>} Normalized saved configuration.
     * @throws {Error} Rejects for invalid values or write failures.
     */
    updateRemoteServerConfig(changes) {
        throw new Error('updateRemoteServerConfig must be implemented');
    }

    /**
     * Starts the embedded remote design server.
     *
     * @abstract
     * @returns {Promise<RemoteServerStatus>} Updated running server status.
     * @throws {Error} Rejects if the web build is missing, the port is unavailable,
     *   or Tailscale Serve fails.
     */
    startRemoteServer() {
        throw new Error('startRemoteServer must be implemented');
    }

    /**
     * Stops the embedded remote design server if running.
     *
     * @abstract
     * @returns {Promise<RemoteServerStatus>} Updated stopped server status.
     * @throws {Error} Rejects if remote hosting is unsupported.
     */
    stopRemoteServer() {
        throw new Error('stopRemoteServer must be implemented');
    }

    /**
     * Generates a single-use pairing code and URL for the running remote server.
     *
     * @abstract
     * @returns {Promise<RemotePairingCode>} New pairing code and URL.
     * @throws {Error} Rejects if the server is not running.
     */
    createRemotePairingCode() {
        throw new Error('createRemotePairingCode must be implemented');
    }

    /**
     * Asks the user to choose an existing project to open.
     * Desktop hosts show a file dialog; remote hosts list the projects found in
     * their configured project folders.
     *
     * @abstract
     * @param {string} label Dialog title.
     * @returns {Promise<string | undefined>}
     *   Absolute project file path, or undefined when the user cancels.
     * @throws {Error} Rejects if projects cannot be listed or the dialog fails.
     */
    chooseProject(label) {
        throw new Error('chooseProject must be implemented');
    }

    /**
     * Asks the user where to save a project and returns the project file path.
     * Desktop hosts show a save dialog; remote hosts ask for a name and place the
     * project in a new folder inside a configured project folder. No files are
     * created or written.
     *
     * @abstract
     * @param {string} label Dialog title.
     * @param {string} suggestedName Project name offered as the default.
     * @param {string} [currentPath] The project's current file path, if it has one.
     * @returns {Promise<string | undefined>}
     *   Absolute project file path, or undefined when the user cancels.
     * @throws {Error} Rejects if the dialog fails or the location cannot be reserved.
     */
    chooseProjectSaveLocation(label, suggestedName, currentPath) {
        throw new Error('chooseProjectSaveLocation must be implemented');
    }

    /**
     * Asks the user to choose a file on the device showing the interface and
     * returns its contents. The host keeps no access to the chosen file.
     *
     * @abstract
     * @param {string} label Dialog title; browsers may not display it.
     * @param {FileDialogFilter[]} [filters] Allowed file-extension groups.
     * @returns {Promise<File | undefined>}
     *   The selected file, or undefined when the user cancels.
     * @throws {Error} Rejects if the file cannot be read.
     */
    chooseInputFile(label, filters) {
        throw new Error('chooseInputFile must be implemented');
    }

    /**
     * Shows a native dialog for choosing one existing file.
     * Hosts without native dialogs reject with code UNSUPPORTED; prefer the
     * intent-level choose operations where one applies.
     *
     * @abstract
     * @param {string} label Dialog title.
     * @param {FileDialogFilter[]} [filters] Allowed file-extension groups.
     * @returns {Promise<string | undefined>}
     *   Selected absolute path, or undefined when the user cancels.
     * @throws {Error} Rejects if the native dialog fails.
     */
    openSingleFileDialog(label, filters) {
        throw new Error('openSingleFileDialog must be implemented');
    }

    /**
     * Shows a native dialog for choosing one existing directory.
     * Hosts without native dialogs reject with code UNSUPPORTED.
     *
     * @abstract
     * @param {string} label Dialog title.
     * @returns {Promise<string | undefined>}
     *   Selected absolute directory path, or undefined when the user cancels.
     * @throws {Error} Rejects if the native dialog fails.
     */
    openFolderDialog(label) {
        throw new Error('openFolderDialog must be implemented');
    }

    /**
     * Shows a native dialog for choosing a destination file.
     * This selects a path; it does not write the file. Hosts without native
     * dialogs reject with code UNSUPPORTED.
     *
     * @abstract
     * @param {string} label Dialog title.
     * @param {string} defaultPath Suggested filename or initial destination path.
     * @param {FileDialogFilter[]} [filters] Allowed file-extension groups.
     * @returns {Promise<string | undefined>}
     *   Selected absolute path, or undefined when the user cancels.
     * @throws {Error} Rejects if the native dialog fails.
     */
    saveSingleFileDialog(label, defaultPath, filters) {
        throw new Error('saveSingleFileDialog must be implemented');
    }

    /**
     * Reads a value from the current application's persistent key-value store.
     * A missing key returns the string '{}', matching the configuration loader's
     * empty-object fallback; it does not return undefined.
     *
     * @abstract
     * @param {string} key Nonempty storage key.
     * @returns {Promise<StoredDataValue>}
     *   Stored JSON-compatible value or the missing-key fallback.
     * @throws {Error}
     *   Rejects for an invalid key, unreadable storage, or invalid stored JSON.
     */
    getStoredData(key) {
        throw new Error('getStoredData must be implemented');
    }

    /**
     * Persists a JSON-compatible value under one application storage key.
     * Existing data for the key is replaced. Objects are serialized; their identity
     * is not preserved across reads.
     *
     * @abstract
     * @param {string} key Nonempty storage key.
     * @param {StoredDataValue} value JSON-compatible data to persist.
     * @returns {Promise<void>} Resolves after the value is written.
     * @throws {Error}
     *  Rejects for an invalid key, serialization failure, or write failure.
     */
    storeData(key, value) {
        throw new Error('storeData must be implemented');
    }

    /**
     * Removes every key in the current application's persistent store.
     * Does not remove project files or other application data.
     *
     * @abstract
     * @returns {Promise<void>}
     *   Resolves after storage is removed; missing storage is harmless.
     * @throws {Error} Rejects if the storage directory cannot be removed.
     */
    clearStoredData() {
        throw new Error('clearStoredData must be implemented');
    }

    /**
     * Lists a directory's entries using forward-slash paths.
     * Recursive results keep each entry relative to the originally requested
     * folder. Result ordering is supplied by the host and is not guaranteed.
     *
     * @abstract
     * @param {string} filename Directory path to enumerate.
     * @param {DirectoryReadOptions} [options={}] Whether to include descendants.
     * @returns {Promise<DirectoryEntry[]>} Entries in the requested directory tree.
     * @throws {Error} Rejects if the path is missing, inaccessible or not a directory.
     */
    readDirectory(filename, options = {}) {
        throw new Error('readDirectory must be implemented');
    }

    /**
     * Reads an entire file as UTF-8 text.
     *
     * @abstract
     * @param {string} filename File path to read.
     * @returns {Promise<string>} Decoded file contents.
     * @throws {Error} Rejects if the file cannot be read.
     */
    readFile(filename) {
        throw new Error('readFile must be implemented');
    }

    /**
     * Writes UTF-8 text, replacing any existing file contents.
     * The Electron host creates missing parents and writes through a temporary
     * sibling before renaming it over the destination.
     *
     * @abstract
     * @param {string} filename Destination file path.
     * @param {string} data Complete replacement contents.
     * @returns {Promise<void>} Resolves after the replacement is written.
     * @throws {Error} Rejects if the destination cannot be written.
     */
    writeFile(filename, data) {
        throw new Error('writeFile must be implemented');
    }

    /**
     * Writes binary contents, replacing any existing file.
     * Uses the same parent-creation and replacement behavior as writeFile().
     *
     * @abstract
     * @param {string} filename Destination file path.
     * @param {ArrayBuffer | Uint8Array} data Complete replacement bytes.
     * @returns {Promise<void>} Resolves after the replacement is written.
     * @throws {Error} Rejects if the destination cannot be written.
     */
    writeBinaryFile(filename, data) {
        throw new Error('writeBinaryFile must be implemented');
    }

    /**
     * Reads an entire file without text decoding.
     *
     * @abstract
     * @param {string} filename File path to read.
     * @returns {Promise<ArrayBuffer>} File contents as a renderer-owned byte buffer.
     * @throws {Error} Rejects if the file cannot be read.
     */
    readBinaryFile(filename) {
        throw new Error('readBinaryFile must be implemented');
    }

    /**
     * Normalizes a path and resolves it against the content directory.
     * An already absolute path remains absolute. The target need not exist.
     *
     * @abstract
     * @param {string} filename Nonempty absolute or relative path.
     * @returns {Promise<string>} Normalized absolute path using host path separators.
     * @throws {Error} Rejects for an empty or nonstring path.
     */
    getAbsolutePath(filename) {
        throw new Error('getAbsolutePath must be implemented');
    }

    /**
     * Reads metadata for a filesystem entry, following symbolic links.
     *
     * @abstract
     * @param {string} filename File or directory path to inspect.
     * @returns {Promise<FileStats>} Entry metadata.
     * @throws {Error} Rejects if the target is missing or cannot be inspected.
     */
    getStats(filename) {
        throw new Error('getStats must be implemented');
    }

    /**
     * Measures the disk space used by a file, or by every file inside a directory
     * and its descendants. A missing path uses no space.
     *
     * @abstract
     * @param {string} filename File or directory path to measure.
     * @returns {Promise<DiskUsage>} Total size and number of files.
     * @throws {Error} Rejects if the target exists but cannot be read.
     */
    getDiskUsage(filename) {
        throw new Error('getDiskUsage must be implemented');
    }

    /**
     * Checks whether a path resolves to a regular file.
     * Missing targets and paths beneath a nondirectory return false; other errors
     * are not treated as absence. Symbolic links are followed.
     *
     * @abstract
     * @param {string} filename File path to inspect.
     * @returns {Promise<boolean>} Whether the target exists and is a regular file.
     * @throws {Error} Rejects for invalid paths or other filesystem errors.
     */
    checkFileExists(filename) {
        throw new Error('checkFileExists must be implemented');
    }

    /**
     * Checks whether a path resolves to a directory.
     * Missing targets and paths beneath a nondirectory return false; other errors
     * are not treated as absence. Symbolic links are followed.
     *
     * @abstract
     * @param {string} filename Directory path to inspect.
     * @returns {Promise<boolean>} Whether the target exists and is a directory.
     * @throws {Error} Rejects for invalid paths or other filesystem errors.
     */
    checkFolderExists(filename) {
        throw new Error('checkFolderExists must be implemented');
    }

    /**
     * Joins and normalizes path segments using host path rules.
     * Does not resolve relative segments against the content directory or require
     * that any component exists.
     *
     * @abstract
     * @param {...string} parts Path segments in order.
     * @returns {Promise<string>} Joined path, or '.' when no segments are supplied.
     * @throws {Error} Rejects if a segment is not a string.
     */
    getJoinedPath(...parts) {
        throw new Error('getJoinedPath must be implemented');
    }

    /**
     * Parses a path without resolving it or accessing the filesystem.
     *
     * @abstract
     * @param {string} filename Path to parse using host path rules.
     * @returns {Promise<PathParts>} Directory, basename, stem, and final extension.
     * @throws {Error} Rejects if the path is not a string.
     */
    getPathParts(filename) {
        throw new Error('getPathParts must be implemented');
    }

    /**
     * Moves or renames a file or directory using the host filesystem.
     * The destination parent must exist. Overwrite behavior follows the host's
     * rename operation. Across devices, the host copies the source without
     * replacing an existing destination, then removes the source.
     *
     * @abstract
     * @param {string} source Existing source path.
     * @param {string} destination New file or directory path.
     * @returns {Promise<void>} Resolves when the move completes.
     * @throws {Error} Rejects if the rename cannot be performed.
     */
    moveFile(source, destination) {
        throw new Error('moveFile must be implemented');
    }

    /**
     * Copies a file or recursively copies a directory.
     * Existing destination files may be overwritten under the host's copy rules.
     *
     * @abstract
     * @param {string} source Existing source file or directory path.
     * @param {string} destination Destination file or directory path.
     * @returns {Promise<void>} Resolves when copying completes.
     * @throws {Error} Rejects if the source cannot be read or the copy cannot be written.
     */
    copyFile(source, destination) {
        throw new Error('copyFile must be implemented');
    }

    /**
     * Creates a directory and any missing parent directories.
     * An existing directory is accepted without modification.
     *
     * @abstract
     * @param {string} filename Directory path to create.
     * @returns {Promise<string | undefined>}
     *   First directory created by the host, or undefined if no creation was needed.
     * @throws {Error} Rejects if an entry blocks creation or the path cannot be created.
     */
    createDirectory(filename) {
        throw new Error('createDirectory must be implemented');
    }

    /**
     * Removes a file or an entire directory tree recursively.
     * Missing targets are accepted. Callers must validate the target before using
     * this destructive operation.
     *
     * @abstract
     * @param {string} filename File or directory path to remove.
     * @returns {Promise<void>}
     *   Resolves after removal or when the target is already absent.
     * @throws {Error} Rejects if the target cannot be removed.
     */
    rmrf(filename) {
        throw new Error('rmrf must be implemented');
    }

    /**
     * Returns the syntactic parent directory of a path.
     * Does not resolve the path or inspect the filesystem.
     *
     * @abstract
     * @param {string} filename Path to parse using host path rules.
     * @returns {Promise<string>} Parent path, or an empty string for a bare filename.
     * @throws {Error} Rejects if the path is not a string.
     */
    getParentPath(filename) {
        throw new Error('getParentPath must be implemented');
    }

    /**
     * Returns a snapshot of the directories exposed through resource URLs.
     * Changing the returned object does not change the host's mount registry.
     *
     * @abstract
     * @returns {Promise<Object<string, string>>}
     *   Mapping from URL prefixes to absolute filesystem paths.
     */
    getMounts() {
        throw new Error('getMounts must be implemented');
    }

    /**
     * Exposes a filesystem directory through an application resource URL.
     * Replaces any existing mapping for the prefix. The Electron resource server
     * rejects requests that escape the directory, including escaping symlinks.
     *
     * @abstract
     * @param {string} path Single-segment URL prefix such as '/project'.
     *   May contain letters, digits, underscores, and hyphens after the initial slash.
     * @param {string} target Directory path, relative to the content directory if needed.
     * @returns {Promise<void>} Resolves after the mapping is registered.
     * @throws {Error} Rejects for an invalid prefix or target path.
     */
    mount(path, target) {
        throw new Error('mount must be implemented');
    }

    /**
     * Removes a resource URL mapping without deleting filesystem contents.
     * An unregistered prefix is accepted without error.
     *
     * @abstract
     * @param {string} path URL prefix previously supplied to mount().
     * @returns {Promise<void>} Resolves after the mapping is removed.
     */
    unmount(path) {
        throw new Error('unmount must be implemented');
    }

    /**
     * Writes text to the host process's standard output without adding a newline.
     *
     * @abstract
     * @param {string} data Text to write, including any desired line terminator.
     * @returns {Promise<void>} Resolves when the host has submitted the write.
     * @throws {Error} Rejects if the host cannot submit the write.
     */
    writeProcessOutput(data) {
        throw new Error('writeProcessOutput must be implemented');
    }

    /**
     * Writes text to the host process's standard error without adding a newline.
     *
     * @abstract
     * @param {string} data Text to write, including any desired line terminator.
     * @returns {Promise<void>} Resolves when the host has submitted the write.
     * @throws {Error} Rejects if the host cannot submit the write.
     */
    writeProcessError(data) {
        throw new Error('writeProcessError must be implemented');
    }

    /**
     * Requests immediate application termination with an exit status.
     * Does not flush pending renderer saves. Normal application shutdown should
     * use the lifecycle coordinator before invoking this operation.
     *
     * @abstract
     * @param {number} [code=0] Integer process exit status.
     * @returns {Promise<void>}
     *   Resolves when the host accepts the request; termination may prevent resumption.
     * @throws {Error} Rejects if the status is not an integer.
     */
    terminateApp(code = 0) {
        throw new Error('terminateApp must be implemented');
    }

    /**
     * Installs the close-request callback and enables host close notifications.
     * In Electron, a new registration replaces the previous close callback. When
     * canDelayClose is true, the host keeps the window open until terminateApp()
     * is explicitly requested; completion of the callback itself does not close
     * the window. Otherwise the callback runs synchronously during the close
     * request and its result decides whether the user is asked to confirm.
     *
     * @abstract
     * @param {PlatformCloseHandler} callback
     *   Handler responsible for coordinating shutdown.
     * @returns {Promise<void>}
     *   Resolves after the handler is installed and the host is ready.
     */
    onWindowClose(callback) {
        throw new Error('onWindowClose must be implemented');
    }

    /**
     * Reloads the renderer immediately without flushing pending work.
     * Callbacks and file watches owned by the old renderer are discarded.
     *
     * @abstract
     * @returns {void} Requests navigation; the caller's renderer is replaced.
     */
    reloadApp() {
        throw new Error('reloadApp must be implemented');
    }

    /**
     * Restores the window from maximized and resizes it to its minimum width,
     * keeping its restored height, then centers it on screen.
     *
     * @abstract
     * @returns {Promise<void>} Resolves after the host applies the new bounds.
     */
    compactWindow() {
        throw new Error('compactWindow must be implemented');
    }

    /**
     * Maximizes the window. Already maximized windows are left unchanged.
     *
     * @abstract
     * @returns {Promise<void>} Resolves after the host requests maximization.
     */
    maximizeWindow() {
        throw new Error('maximizeWindow must be implemented');
    }

    /**
     * Scales the whole window's content, like browser zoom. CSS pixel
     * measurements and media queries follow the zoomed viewport.
     *
     * @abstract
     * @param {number} factor Zoom factor, where 1 is unscaled.
     * @returns {Promise<void>} Resolves after the host applies the zoom.
     */
    setZoomFactor(factor) {
        throw new Error('setZoomFactor must be implemented');
    }

    /**
     * Starts watching one file after host metadata changes settle for 250 ms.
     * The parent directory must exist; the file itself may initially be absent.
     * Reports changes, deletion, recreation, and errors without an initial event.
     * Use onFileChange() to receive notifications and filter them by identifier.
     * Watches are released when the renderer navigates, crashes, or closes.
     *
     * @abstract
     * @param {string} id Nonempty identifier unique among this renderer's active watches.
     * @param {string} filename Absolute or content-relative file path to watch.
     * @returns {Promise<void>} Resolves when the watch's initial state has been read.
     * @throws {Error} Rejects for duplicate/invalid identifiers or watch setup failures.
     */
    startFileWatch(id, filename) {
        throw new Error('startFileWatch must be implemented');
    }

    /**
     * Stops a file watch and cancels its pending settling timer.
     * Unknown identifiers are accepted. This does not remove onFileChange()
     * listeners; those have their own unsubscribe functions.
     *
     * @abstract
     * @param {string} id Identifier supplied to startFileWatch().
     * @returns {Promise<void>} Resolves after the watch is stopped.
     */
    stopFileWatch(id) {
        throw new Error('stopFileWatch must be implemented');
    }

    /**
     * Subscribes to notifications from all of this renderer's file watches.
     * Registration does not create a watch. Multiple listeners may be installed;
     * each callback must filter events for its own watch identifier.
     *
     * @abstract
     * @param {PlatformFileChangeHandler} callback
     *   Handler receiving each watch notification.
     * @returns {function(): void} Removes only this listener when invoked.
     */
    onFileChange(callback) {
        throw new Error('onFileChange must be implemented');
    }

    /**
     * Signals that renderer startup has finished and file-open requests can be delivered.
     * Register onOpenFile() before signaling readiness to receive queued requests.
     *
     * @abstract
     * @returns {void} Sends the readiness notification without waiting for a reply.
     */
    ready() {
        throw new Error('ready must be implemented');
    }

    /**
     * Subscribes to host file-open requests for this renderer's lifetime.
     * Each registration adds a listener. The host delivers queued launch requests
     * after ready(); the subscription does not provide an unsubscribe operation.
     *
     * @abstract
     * @param {PlatformOpenFileHandler} callback
     *   Handler receiving each absolute file path.
     * @returns {void} Registers the listener synchronously.
     */
    onOpenFile(callback) {
        throw new Error('onOpenFile must be implemented');
    }

    /**
     * Whether exports can be rendered in hidden windows that run alongside the
     * main window, each in a renderer process of its own.
     *
     * @abstract
     * @returns {boolean} True when runRenderJob() and serveRenderJobs() work.
     */
    get canUseRenderWorkers() {
        throw new Error('canUseRenderWorkers must be implemented');
    }

    /**
     * Describes the machine, for deciding how many render workers to use.
     *
     * @abstract
     * @returns {Promise<{cpus: number, freeMemory: number, totalMemory: number}>}
     *   Logical processors, and free and total memory in bytes.
     */
    getSystemResources() {
        throw new Error('getSystemResources must be implemented');
    }

    /**
     * Runs a job in a render worker, starting the worker first if needed. Each
     * slot is one worker, which runs one job at a time.
     *
     * @abstract
     * @param {number} slot Which worker runs the job.
     * @param {object} job Structured-cloneable job description.
     * @returns {Promise<any>} What the worker's handler returned.
     * @throws {Error} Rejects when the handler fails or the worker stops.
     */
    runRenderJob(slot, job) {
        throw new Error('runRenderJob must be implemented');
    }

    /**
     * Closes all render workers. Jobs they are running are rejected.
     *
     * @abstract
     * @returns {Promise<void>}
     */
    closeRenderWorkers() {
        throw new Error('closeRenderWorkers must be implemented');
    }

    /**
     * Subscribes to progress that render workers report for their jobs.
     *
     * @abstract
     * @param {function({slot: number, value: any}): void} callback
     * @returns {function(): void} Removes the listener.
     */
    onRenderProgress(callback) {
        throw new Error('onRenderProgress must be implemented');
    }

    /**
     * In a render worker, runs the jobs the main window sends, and tells the host
     * the worker is ready for them.
     *
     * @abstract
     * @param {function(object, function(any): void): Promise<any>} handler
     *   Receives each job and a function that reports progress, and returns
     *   its result.
     * @returns {Promise<void>} Resolves once the host knows the worker is ready.
     */
    serveRenderJobs(handler) {
        throw new Error('serveRenderJobs must be implemented');
    }
}
