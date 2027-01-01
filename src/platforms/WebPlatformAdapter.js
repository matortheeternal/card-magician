import PlatformAdapter from './PlatformAdapter.js';
import RpcClient from './web/RpcClient.js';
import FileWatchChannel from './web/FileWatchChannel.js';
import WindowCloseGuard from './web/WindowCloseGuard.js';
import safeStringify from '../shared/thePrinter.js';
import { pickLocalFile } from './web/pickLocalFile.js';

function createClientId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

function unsupported(operation) {
    const error = new Error(`${operation} is not available in the web version.`);
    error.code = 'UNSUPPORTED';
    return Promise.reject(error);
}

function loadProjectDialogs() {
    return import('./web/projects/projectDialogs.js');
}

export default class WebPlatformAdapter extends PlatformAdapter {
    #clientId = createClientId();
    #rpc = new RpcClient('/api/rpc', this.#clientId);
    #fileWatches = new FileWatchChannel(`/api/events?client=${this.#clientId}`);
    #closeGuard = new WindowCloseGuard();

    call(operation, ...args) {
        return this.#rpc.call(operation, ...args);
    }

    debugLog(level, message, args) {
        const details = args.map(value => safeStringify(value)).join('\n');
        return this.call('debugLog', `[${level}] ${message}\n${details}\n`);
    }

    async openUrl(url) {
        if (!['https:', 'http:'].includes(new URL(url).protocol))
            throw new Error('Only HTTP and HTTPS URLs can be opened externally');
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    registryRequest(endpoint, etag) {
        return unsupported('Managing extensions');
    }

    getInstalledExtensions() {
        return unsupported('Managing extensions');
    }

    installRegistryExtension(id, type, version) {
        return unsupported('Managing extensions');
    }

    uninstallRegistryExtension(id, type) {
        return unsupported('Managing extensions');
    }

    downloadRegistryExtension(id, version, destination) {
        return unsupported('Managing extensions');
    }

    sysopen(path) {
        return unsupported('Opening files with system applications');
    }

    openSvgEditor(executable, filename) {
        return unsupported('Launching an SVG editor');
    }

    mtgrrVersion() {
        return unsupported('Running mtgrr');
    }

    mtgrrDownloadModels() {
        return unsupported('Running mtgrr');
    }

    cardReaderStart() {
        return unsupported('Importing card images');
    }

    cardReaderNext() {
        return unsupported('Importing card images');
    }

    cardReaderClose() {
        return Promise.resolve();
    }

    get canInstallLocalPackages() {
        return appEnvironment.capabilities?.installLocalPackages === true;
    }

    get canOpenFilesExternally() {
        return false;
    }

    get canLaunchExternalEditors() {
        return false;
    }

    get canRunCardReader() {
        return false;
    }

    get canQuit() {
        return false;
    }

    get canDelayClose() {
        return false;
    }

    get canHostRemoteServer() {
        return false;
    }

    get canManageArtLibrary() {
        return false;
    }

    scanImageFolder(folder) {
        return unsupported('Scanning art folders');
    }

    hashFile(filename) {
        return unsupported('Hashing art files');
    }

    shareFile(source, target, hash) {
        return unsupported('Sharing art files');
    }

    trashItem(filename) {
        return unsupported('Moving files to the trash');
    }

    requestArtSource(url, options) {
        return unsupported('Searching art sources');
    }

    get canUseRenderWorkers() {
        return false;
    }

    getSystemResources() {
        return unsupported('Render workers');
    }

    runRenderJob(slot, job) {
        return unsupported('Render workers');
    }

    closeRenderWorkers() {
        return unsupported('Render workers');
    }

    onRenderProgress(callback) {
        return () => {};
    }

    serveRenderJobs(handler) {
        return unsupported('Render workers');
    }

    get canUseVersionControl() {
        return false;
    }

    get canPublish() {
        return false;
    }
    getRemoteServerStatus() {
        return unsupported('Hosting a remote server');
    }

    updateRemoteServerConfig(changes) {
        return unsupported('Hosting a remote server');
    }

    startRemoteServer() {
        return unsupported('Hosting a remote server');
    }

    stopRemoteServer() {
        return unsupported('Hosting a remote server');
    }

    createRemotePairingCode() {
        return unsupported('Hosting a remote server');
    }

    async chooseProject(label) {
        const { chooseProject } = await loadProjectDialogs();
        return chooseProject(this, label);
    }

    async chooseProjectSaveLocation(label, suggestedName) {
        const { chooseProjectSaveLocation } = await loadProjectDialogs();
        return chooseProjectSaveLocation(this, label, suggestedName);
    }

    chooseInputFile(label, filters) {
        return pickLocalFile(filters);
    }

    openSingleFileDialog(label, filters) {
        return unsupported('Browsing server files');
    }

    openFolderDialog(label) {
        return unsupported('Browsing server folders');
    }

    saveSingleFileDialog(label, defaultPath, filters) {
        return unsupported('Browsing server files');
    }

    listProjects() {
        return this.call('listProjects');
    }

    createProjectPath(name) {
        return this.call('createProjectPath', name);
    }

    getStoredData(key) {
        return this.call('getStoredData', key);
    }

    storeData(key, value) {
        return this.call('storeData', key, value);
    }

    async setColorScheme() {}

    clearStoredData() {
        return this.call('clearStoredData');
    }

    readDirectory(filename, options = {}) {
        return this.call('readDirectory', filename, options);
    }

    readFile(filename) {
        return this.call('readFile', filename);
    }

    writeFile(filename, data) {
        return this.call('writeFile', filename, data);
    }

    writeBinaryFile(filename, data) {
        return this.call('writeBinaryFile', filename, data);
    }

    readBinaryFile(filename) {
        return this.call('readBinaryFile', filename);
    }

    getAbsolutePath(filename) {
        return this.call('getAbsolutePath', filename);
    }

    getStats(filename) {
        return this.call('getStats', filename);
    }

    getDiskUsage(filename) {
        return this.call('getDiskUsage', filename);
    }

    checkFileExists(filename) {
        return this.call('checkFileExists', filename);
    }

    checkFolderExists(filename) {
        return this.call('checkFolderExists', filename);
    }

    getJoinedPath(...parts) {
        return this.call('getJoinedPath', ...parts);
    }

    getPathParts(filename) {
        return this.call('getPathParts', filename);
    }

    moveFile(source, destination) {
        return this.call('moveFile', source, destination);
    }

    copyFile(source, destination) {
        return this.call('copyFile', source, destination);
    }

    createDirectory(filename) {
        return this.call('createDirectory', filename);
    }

    rmrf(filename) {
        return this.call('rmrf', filename);
    }

    async getParentPath(filename) {
        return (await this.getPathParts(filename)).parentPath;
    }

    getMounts() {
        return this.call('getMounts');
    }

    mount(path, target) {
        return this.call('mount', path, target);
    }

    unmount(path) {
        return this.call('unmount', path);
    }

    async writeProcessOutput(data) {
        console.log(data);
    }

    async writeProcessError(data) {
        console.error(data);
    }

    async terminateApp(code = 0) {
        if (!Number.isInteger(code)) throw new TypeError('Exit code must be an integer.');
        this.#closeGuard.release();
        window.close();
        setTimeout(() => window.location.reload(), 0);
    }

    async onWindowClose(callback) {
        this.#closeGuard.install(callback);
    }

    reloadApp() {
        this.#closeGuard.release();
        window.location.reload();
    }

    async compactWindow() {}

    async maximizeWindow() {}

    async setZoomFactor() {}

    startFileWatch(id, filename) {
        this.#fileWatches.open();
        return this.call('watchFile', id, filename);
    }

    stopFileWatch(id) {
        return this.call('unwatchFile', id);
    }

    onFileChange(callback) {
        return this.#fileWatches.subscribe(callback);
    }

    ready() {}

    onOpenFile(callback) {}
}
