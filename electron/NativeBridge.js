import { app, dialog, ipcMain, nativeTheme, shell } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import FileWatchSet from '../host/FileWatchSet.js';
import { launchSvgEditor } from './launchSvgEditor.js';
import CardReaderSessions from './cardReaderSession.js';
import FileSystem from '../host/FileSystem.js';
import Storage from '../host/Storage.js';
import ExtensionRegistry from './ExtensionRegistry.js';
import RemoteServer from './RemoteServer.js';
import { origin } from './ResourceServer.js';

const fileOperations = [
    'readDirectory', 'readFile', 'writeFile', 'readBinaryFile', 'writeBinaryFile',
    'getStats', 'getDiskUsage', 'getAbsolutePath', 'getJoinedPath', 'getPathParts',
    'checkFileExists', 'checkFolderExists',
    'moveFile', 'copyFile', 'createDirectory', 'rmrf'
];

export default class NativeBridge {
    constructor(window, environment, resources, lifecycle) {
        Object.assign(this, { window, environment, resources, lifecycle });
        this.files = new FileSystem(environment.paths.content);
        this.storage = new Storage(environment.paths.data);
        this.registry = new ExtensionRegistry(environment);
        this.remoteServer = new RemoteServer(environment);
        this.cardReader = new CardReaderSessions();
        this.operations = this.createOperations();
        this.fileWatches = new FileWatchSet(event => this.sendFileWatchEvent(event));
        window.webContents.on('did-start-navigation', (_event, _url, inPlace, main) => {
            if (main && !inPlace) {
                this.closeFileWatchers();
                void this.cardReader.closeAll();
            }
        });
        window.webContents.on('render-process-gone', () => {
            this.closeFileWatchers();
            void this.cardReader.closeAll();
        });
        window.on('closed', () => {
            this.closeFileWatchers();
            void this.cardReader.closeAll();
            void this.remoteServer.stop();
        });
    }

    trusted(event, bootstrap = false) {
        if (event.sender !== this.window.webContents
            || event.senderFrame !== event.sender.mainFrame) return false;
        return bootstrap || event.senderFrame.url.startsWith(`${origin}/`);
    }

    start() {
        ipcMain.on('card-magician:metadata', event => {
            event.returnValue = this.trusted(event, true)
                ? this.environment
                : null;
        });
        ipcMain.handle('card-magician:native', (event, operation, args) => {
            return this.handle(event, operation, args);
        });
    }

    async handle(event, operation, args) {
        const valid = this.trusted(event) && Object.hasOwn(this.operations, operation)
            && Array.isArray(args);
        if (!valid) {
            const error = { message: 'Invalid native request', code: 'ACCESS_DENIED' };
            return { error };
        }
        try {
            return { value: await this.operations[operation](...args) };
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
            openSvgEditor: (executable, filename) => {
                return launchSvgEditor(executable, this.files.absolute(filename));
            },
            cardReaderOpen: modelDir => this.cardReader.open(modelDir),
            cardReaderDetect: (sessionId, imagePath) => {
                return this.cardReader.detect(sessionId, imagePath);
            },
            cardReaderReadLines: (sessionId, imagePath, scale, foundLines, maskKey) => {
                return this.cardReader.readLines(
                    sessionId, imagePath, scale, foundLines, maskKey
                );
            },
            cardReaderClose: sessionId => this.cardReader.close(sessionId),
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
            createRemotePairingCode: () => this.remoteServer.createPairingCode()
        });

        this.addTestOperations(operations);
        return operations;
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
