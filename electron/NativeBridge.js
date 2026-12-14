import { app, dialog, ipcMain, nativeTheme, safeStorage, shell } from 'electron';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import FileWatchSet from '../host/FileWatchSet.js';
import { launchSvgEditor } from './launchSvgEditor.js';
import CardReaderService from './CardReaderService.js';
import FileSystem from '../host/FileSystem.js';
import { hashFile, scanImageFolder } from '../host/imageFolder.js';
import { shareFile } from '../host/sharedFiles.js';
import { requestArtSource } from '../host/artSourceRequest.js';
import Storage from '../host/Storage.js';
import ExtensionRegistry from './ExtensionRegistry.js';
import RemoteServer from './RemoteServer.js';
import CredentialStore from './CredentialStore.js';
import AuthService from './auth/AuthService.js';
import GitService from './git/GitService.js';
import PublishService from './publishing/PublishService.js';
import { launchTerminal } from './git/launchTerminal.js';
import { origin } from './ResourceServer.js';

const fileOperations = [
    'readDirectory', 'readFile', 'writeFile', 'readBinaryFile', 'writeBinaryFile',
    'getStats', 'getDiskUsage', 'getAbsolutePath', 'getJoinedPath', 'getPathParts',
    'checkFileExists', 'checkFolderExists',
    'moveFile', 'copyFile', 'createDirectory', 'rmrf'
];

// What render workers may do: read the workspace and project, and write export
// outputs. Mounts are shared with the main window, so a worker can add the
// mounts it needs but never remove one. Settings a worker changes while it
// loads a game or project are kept in that worker only: saving its copy could
// undo a change the main window made meanwhile.
const renderWorkerOperations = [
    'readDirectory', 'readFile', 'writeFile', 'readBinaryFile', 'writeBinaryFile',
    'getStats', 'getAbsolutePath', 'getJoinedPath', 'getPathParts',
    'checkFileExists', 'checkFolderExists', 'createDirectory',
    'debugLog', 'getStoredData', 'getMounts', 'mount'
];

export default class NativeBridge {
    constructor(window, environment, resources, lifecycle, renderWorkers) {
        Object.assign(this, { window, environment, resources, lifecycle, renderWorkers });
        this.files = new FileSystem(environment.paths.content);
        this.storage = new Storage(environment.paths.data);
        this.registry = new ExtensionRegistry(environment);
        this.remoteServer = new RemoteServer(environment);
        this.cardReader = new CardReaderService();
        this.credentials = new CredentialStore(environment.paths.data, { safeStorage });
        this.auth = new AuthService(this.credentials, {
            openExternal: url => this.openUrl(url)
        });
        this.git = new GitService(this.credentials);
        this.publishing = new PublishService(this.credentials, this.git);
        this.operations = this.createOperations();
        this.workerOperations = new WeakMap();
        this.fileWatches = new FileWatchSet(event => this.sendFileWatchEvent(event));
        window.webContents.on('did-start-navigation', (_event, _url, inPlace, main) => {
            if (main && !inPlace) this.releaseWindowResources();
        });
        window.webContents.on('render-process-gone', () => this.releaseWindowResources());
        window.on('closed', () => {
            this.releaseWindowResources();
            void this.remoteServer.stop();
        });
    }

    isRenderWorker(webContents) {
        return this.renderWorkers?.isWorker(webContents) ?? false;
    }

    trusted(event, bootstrap = false) {
        const known = event.sender === this.window.webContents
            || this.isRenderWorker(event.sender);
        if (!known || event.senderFrame !== event.sender.mainFrame) return false;
        return bootstrap || event.senderFrame.url.startsWith(`${origin}/`);
    }

    metadataFor(event) {
        if (!this.trusted(event, true)) return null;
        if (!this.isRenderWorker(event.sender)) return this.environment;
        return { ...this.environment, renderWorker: true };
    }

    operationsFor(event) {
        if (!this.trusted(event)) return null;
        if (event.sender === this.window.webContents) return this.operations;
        let operations = this.workerOperations.get(event.sender);
        if (!operations) {
            operations = this.createWorkerOperations(event.sender);
            this.workerOperations.set(event.sender, operations);
        }
        return operations;
    }

    start() {
        ipcMain.on('card-magician:metadata', event => {
            event.returnValue = this.metadataFor(event);
        });
        ipcMain.handle('card-magician:native', (event, operation, args) => {
            return this.handle(event, operation, args);
        });
    }

    async handle(event, operation, args) {
        const operations = this.operationsFor(event);
        const valid = operations && Object.hasOwn(operations, operation)
            && Array.isArray(args);
        if (!valid) {
            const message = `Invalid native request: ${String(operation).slice(0, 64)}`;
            const error = { message, code: 'ACCESS_DENIED' };
            return { error };
        }
        try {
            return { value: await operations[operation](...args) };
        } catch (error) {
            return { error: { message: error.message, code: error.code } };
        }
    }

    createOperations() {
        const operations = {};
        for (const name of fileOperations)
            operations[name] = this.files[name].bind(this.files);

        Object.assign(operations, this.dialogOperations(), {
            registryRequest: (endpoint, etag) => this.registry.request(endpoint, etag),
            getInstalledExtensions: () => this.registry.installed(),
            installRegistryExtension: (id, type, version) =>
                this.registry.install(id, type, version),
            uninstallRegistryExtension: (id, type) => this.registry.uninstall(id, type),
            downloadRegistryExtension: (id, version, destination) =>
                this.registry.downloadTo(id, version, destination),
            debugLog: line => this.appendLog(line),
            getStoredData: key => this.storage.get(key),
            storeData: (key, value) => this.storage.set(key, value),
            clearStoredData: () => this.storage.clear(),
            openUrl: url => this.openUrl(url),
            open: filename => this.openPath(filename),
            scanImageFolder: folder => scanImageFolder(this.files.absolute(folder)),
            hashFile: filename => hashFile(this.files.absolute(filename)),
            shareFile: (source, target, hash) => shareFile(
                this.files.absolute(source), this.files.absolute(target), hash
            ),
            trashItem: filename => shell.trashItem(this.files.absolute(filename)),
            requestArtSource: (url, options) => requestArtSource(url, options),
            openSvgEditor: (executable, filename) => {
                return launchSvgEditor(executable, this.files.absolute(filename));
            },
            cardReaderOpen: cacheDir => {
                return this.cardReader.open(this.files.absolute(cacheDir));
            },
            cardReaderRead: imagePath => this.cardReader.read(imagePath),
            cardReaderClose: () => this.cardReader.close(),
            watchFile: (id, filename) => this.watchFile(id, filename),
            unwatchFile: id => this.unwatchFile(id),
            getMounts: () => this.resources.getMounts(),
            mount: (url, target) => {
                this.resources.mount(url, this.files.absolute(target));
            },
            unmount: url => this.resources.unmount(url),
            writeProcessOutput: data => { process.stdout.write(data); },
            writeProcessError: data => { process.stderr.write(data); },
            setColorScheme: scheme => { nativeTheme.themeSource = scheme; },
            compactWindow: () => this.compactWindow(),
            maximizeWindow: () => this.window.maximize(),
            setZoomFactor: factor => this.window.webContents.setZoomFactor(factor),
            checkApplicationUpdate: async () => {
                return (await this.applicationUpdates())?.check();
            },
            downloadApplicationUpdate: async () => {
                return (await this.applicationUpdates())?.download();
            },
            restartForApplicationUpdate: async () => {
                (await this.applicationUpdates())?.requestInstall(this.lifecycle);
            },
            readyToClose: () => this.lifecycle.readyToClose(),
            terminateApp: async code => {
                await this.remoteServer.stop();
                return this.lifecycle.exit(code);
            },
            getRemoteServerStatus: () => this.remoteServer.getStatus(),
            updateRemoteServerConfig: changes => this.remoteServer.updateConfig(changes),
            startRemoteServer: () => this.remoteServer.start(),
            stopRemoteServer: () => this.remoteServer.stop(),
            createRemotePairingCode: () => this.remoteServer.createPairingCode(),
            isCredentialEncryptionAvailable: () => this.auth.isEncryptionAvailable(),
            listConnectedAccounts: () => this.auth.listAccounts(),
            connectAccountWithToken: (provider, token) =>
                this.auth.connectWithToken(provider, token),
            disconnectAccount: provider => this.auth.disconnect(provider),
            startGitHubDeviceFlow: clientId => this.auth.startGitHubDeviceFlow(clientId),
            pollGitHubDeviceFlow: (deviceCode, clientId) =>
                this.auth.pollGitHubDeviceFlow(deviceCode, clientId),
            startNetlifyLogin: clientId => this.auth.startNetlifyLogin(clientId),
            getCloudflareTokenUrl: () => this.auth.getCloudflareTokenUrl(),
            gitCheckAvailable: executable => this.git.checkAvailability(executable),
            gitStatus: dir => this.git.getStatus(this.files.absolute(dir)),
            gitInit: (dir, options) => this.git.init(this.files.absolute(dir), options),
            gitSetRemote: (dir, url) => this.git.setRemote(this.files.absolute(dir), url),
            gitCommit: (dir, options) =>
                this.git.commit(this.files.absolute(dir), options),
            gitFetch: dir => this.git.fetch(this.files.absolute(dir)),
            gitSync: (dir, options) =>
                this.git.sync(this.files.absolute(dir), options),
            gitHistory: (dir, limit) =>
                this.git.getHistory(this.files.absolute(dir), limit),
            gitRestoreFile: (dir, hash, file) =>
                this.git.restoreFile(this.files.absolute(dir), hash, file),
            gitRestoreCheckpoint: (dir, hash) =>
                this.git.restoreCheckpoint(this.files.absolute(dir), hash),
            gitConflictVersions: (dir, file) =>
                this.git.getConflictVersions(this.files.absolute(dir), file),
            gitResolveConflict: (dir, file, choice) =>
                this.git.resolveConflict(this.files.absolute(dir), file, choice),
            gitUpdateIgnore: (dir, options) =>
                this.git.updateGitIgnore(this.files.absolute(dir), options),
            openTerminal: (dir, executable) =>
                launchTerminal(this.files.absolute(dir), executable),
            publishProject: options => this.publishing.publish({
                ...options,
                projectDir: this.files.absolute(options.projectDir)
            }),
            createCardYard: options => this.publishing.createCardYard(options),
            getHubBuildStatus: options => this.publishing.getHubBuildStatus(options)
        }, this.renderWorkerOperations());

        this.addTestOperations(operations);
        return operations;
    }

    renderWorkerOperations() {
        return {
            getSystemResources: () => ({
                cpus: os.availableParallelism(),
                freeMemory: os.freemem(),
                totalMemory: os.totalmem()
            }),
            runRenderJob: (slot, job) => this.renderWorkers.run(slot, job),
            closeRenderWorkers: () => this.renderWorkers.close()
        };
    }

    createWorkerOperations(sender) {
        const operations = {};
        for (const name of renderWorkerOperations)
            operations[name] = this.operations[name];
        return Object.assign(operations, {
            unmount: () => {},
            storeData: () => {},
            setColorScheme: () => {},
            renderWorkerReady: () => this.renderWorkers.ready(sender),
            reportRenderJobProgress: (id, value) => {
                this.renderWorkers.progress(sender, id, value);
            },
            finishRenderJob: (id, outcome) => {
                this.renderWorkers.finish(sender, id, outcome);
            }
        });
    }

    async applicationUpdates() {
        if (!app.isPackaged || this.environment.id !== 'cardmagician') return;
        this.updates ??= import('./autoUpdates.js')
            .then(({ createApplicationUpdates }) => createApplicationUpdates());
        return this.updates;
    }

    async watchFile(id, filename) {
        await this.fileWatches.watch(id, this.files.absolute(filename));
    }

    sendFileWatchEvent(event) {
        if (this.window.webContents.isDestroyed()) return;
        this.window.webContents.send('card-magician:file-watch', event);
    }

    compactWindow() {
        const [minimumWidth] = this.window.getMinimumSize();
        const { height } = this.window.getNormalBounds();
        this.window.unmaximize();
        this.window.setSize(minimumWidth, height);
        this.window.center();
    }

    unwatchFile(id) {
        this.fileWatches.unwatch(id);
    }

    closeFileWatchers() {
        this.fileWatches.clear();
    }

    releaseWindowResources() {
        this.closeFileWatchers();
        this.cardReader.close().catch(error => console.error(error));
    }

    dialogOperations() {
        return {
            openSingleFileDialog: (title, filters) => this.openDialog({
                title, filters, properties: ['openFile']
            }),
            openFolderDialog: title => this.openDialog({
                title, properties: ['openDirectory']
            }),
            saveSingleFileDialog: (title, defaultPath, filters) => {
                return this.saveDialog({ title, defaultPath, filters });
            }
        };
    }

    async openDialog(options) {
        const result = await dialog.showOpenDialog(this.window, options);
        return result.canceled ? undefined : result.filePaths[0];
    }

    async saveDialog(options) {
        const result = await dialog.showSaveDialog(this.window, options);
        return result.canceled ? undefined : result.filePath;
    }

    appendLog(line) {
        return fs.appendFile(path.join(this.environment.paths.data, 'app.log'), line);
    }

    async openUrl(url) {
        if (!['https:', 'http:'].includes(new URL(url).protocol))
            throw new Error('Only HTTP and HTTPS URLs can be opened externally');
        await shell.openExternal(url);
    }

    async openPath(filename) {
        const error = await shell.openPath(this.files.absolute(filename));
        if (error) throw new Error(error);
    }

    addTestOperations(operations) {
        const { id, args } = this.environment;
        const exitTest = id.startsWith('cardmagician.exit.')
            && args.includes('--test-exit');
        if (!exitTest) return;
        operations.testWindowClose = () => { setImmediate(() => this.window.close()); };
        operations.testAppQuit = () => { setImmediate(() => app.quit()); };
    }
}
