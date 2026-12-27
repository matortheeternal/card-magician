import PlatformAdapter from './PlatformAdapter.js';
import { createDesktopOperations } from './electronDesktopOperations.js';
import safeStringify from '../shared/thePrinter.js';

const native = window.cardMagicianNative;

async function call(operation, ...args) {
    const result = await native.call(operation, args);
    if (result.error) {
        const error = new Error(result.error.message);
        error.code = result.error.code;
        throw error;
    }
    return result.value;
}

function projectFilters() {
    const L = localize('project-manager');
    return [
        { name: L`Project Files`, extensions: ['cmproj'] },
        { name: L`All files`, extensions: ['*'] }
    ];
}

export default class ElectronPlatformAdapter extends PlatformAdapter {
    get canInstallLocalPackages() {
        return true;
    }

    get canOpenFilesExternally() {
        return true;
    }

    get canLaunchExternalEditors() {
        return true;
    }

    get canRunCardReader() {
        return true;
    }

    get canQuit() {
        return true;
    }

    get canDelayClose() {
        return true;
    }

    get canHostRemoteServer() {
        return true;
    }

    get canManageArtLibrary() {
        return true;
    }

    scanImageFolder(folder) {
        return call('scanImageFolder', folder);
    }

    hashFile(filename) {
        return call('hashFile', filename);
    }

    shareFile(source, target, hash) {
        return call('shareFile', source, target, hash);
    }

    trashItem(filename) {
        return call('trashItem', filename);
    }

    requestArtSource(url, options = {}) {
        return call('requestArtSource', url, options);
    }

    get canUseRenderWorkers() {
        return typeof native.onRenderJob === 'function';
    }

    get canUseVersionControl() {
        return !appEnvironment.renderWorker;
    }

    get canPublish() {
        return true;
    }

    getRemoteServerStatus() {
        return call('getRemoteServerStatus');
    }

    updateRemoteServerConfig(changes) {
        return call('updateRemoteServerConfig', changes);
    }

    startRemoteServer() {
        return call('startRemoteServer');
    }

    stopRemoteServer() {
        return call('stopRemoteServer');
    }

    createRemotePairingCode() {
        return call('createRemotePairingCode');
    }

    chooseProject(label) {
        return this.openSingleFileDialog(label, projectFilters());
    }

    chooseProjectSaveLocation(label, suggestedName, currentPath) {
        const defaultPath = currentPath || `${suggestedName}.cmproj`;
        return this.saveSingleFileDialog(label, defaultPath, projectFilters());
    }

    async chooseInputFile(label, filters) {
        const filePath = await this.openSingleFileDialog(label, filters);
        if (!filePath) return undefined;
        const [bytes, { filename }] = await Promise.all([
            this.readBinaryFile(filePath), this.getPathParts(filePath)
        ]);
        return new File([bytes], filename);
    }

    debugLog(level, message, args) {
        const details = args.map(value => safeStringify(value)).join('\n');
        return call('debugLog', `[${level}] ${message}\n${details}\n`);
    }

    openUrl(url) {
        return call('openUrl', url);
    }

    checkApplicationUpdate() {
        return call('checkApplicationUpdate');
    }

    downloadApplicationUpdate() {
        return call('downloadApplicationUpdate');
    }

    restartForApplicationUpdate() {
        return call('restartForApplicationUpdate');
    }

    registryRequest(endpoint, etag) {
        return call('registryRequest', endpoint, etag);
    }

    getInstalledExtensions() {
        return call('getInstalledExtensions');
    }

    installRegistryExtension(id, type, version) {
        return call('installRegistryExtension', id, type, version);
    }

    uninstallRegistryExtension(id, type) {
        return call('uninstallRegistryExtension', id, type);
    }

    downloadRegistryExtension(id, version, destination) {
        return call('downloadRegistryExtension', id, version, destination);
    }

    sysopen(path) {
        return call('open', path);
    }

    openSvgEditor(executable, filename) {
        return call('openSvgEditor', executable, filename);
    }

    cardReaderOpen(cacheDir) {
        return call('cardReaderOpen', cacheDir);
    }

    cardReaderRead(imagePath) {
        return call('cardReaderRead', imagePath);
    }

    cardReaderClose() {
        return call('cardReaderClose');
    }

    openSingleFileDialog(label, filters) {
        return call('openSingleFileDialog', label, filters);
    }

    openFolderDialog(label) {
        return call('openFolderDialog', label);
    }

    saveSingleFileDialog(label, defaultPath, filters) {
        return call('saveSingleFileDialog', label, defaultPath, filters);
    }

    getStoredData(key) {
        return call('getStoredData', key);
    }

    storeData(key, value) {
        return call('storeData', key, value);
    }

    async setColorScheme(scheme) {
        if (!appEnvironment.supportsNativeColorScheme) return;
        return call('setColorScheme', scheme);
    }

    clearStoredData() {
        return call('clearStoredData');
    }

    /**
     * @param {string} filename
     * @param {{ recursive?: boolean }} [options]
     * @returns {Promise<DirectoryEntry[]>}
     */
    readDirectory(filename, options = {}) {
        return call('readDirectory', filename, options);
    }

    /**
     * @param {string} filename
     * @returns {Promise<string>}
     */
    readFile(filename) {
        return call('readFile', filename);
    }

    /**
     * @param {string} filename
     * @param {string} data
     * @returns {Promise<void>}
     */
    writeFile(filename, data) {
        return call('writeFile', filename, data);
    }

    /**
     * @param {string} filename
     * @param {ArrayBuffer | Uint8Array} data
     * @returns {Promise<void>}
     */
    writeBinaryFile(filename, data) {
        return call('writeBinaryFile', filename, data);
    }

    /**
     * @param {string} filename
     * @returns {Promise<ArrayBuffer>}
     */
    async readBinaryFile(filename) {
        const bytes = await call('readBinaryFile', filename);
        return new Uint8Array(bytes).buffer;
    }

    /**
     * @param {string} filename
     * @returns {Promise<string>}
     */
    getAbsolutePath(filename) {
        return call('getAbsolutePath', filename);
    }

    /**
     * @param {string} filename
     * @returns {Promise<FileStats>}
     */
    getStats(filename) {
        return call('getStats', filename);
    }

    /**
     * @param {string} filename
     * @returns {Promise<DiskUsage>}
     */
    getDiskUsage(filename) {
        return call('getDiskUsage', filename);
    }

    /**
     * @param {string} filename
     * @returns {Promise<boolean>}
     */
    checkFileExists(filename) {
        return call('checkFileExists', filename);
    }

    /**
     * @param {string} filename
     * @returns {Promise<boolean>}
     */
    checkFolderExists(filename) {
        return call('checkFolderExists', filename);
    }

    /**
     * @param {...string} parts
     * @returns {Promise<string>}
     */
    getJoinedPath(...parts) {
        return call('getJoinedPath', ...parts);
    }

    /**
     * @param {string} filename
     * @returns {Promise<PathParts>}
     */
    getPathParts(filename) {
        return call('getPathParts', filename);
    }

    /**
     * @param {string} source
     * @param {string} destination
     * @returns {Promise<void>}
     */
    moveFile(source, destination) {
        return call('moveFile', source, destination);
    }

    /**
     * @param {string} source
     * @param {string} destination
     * @returns {Promise<void>}
     */
    copyFile(source, destination) {
        return call('copyFile', source, destination);
    }

    /**
     * @param {string} filename
     * @returns {Promise<string | undefined>}
     */
    createDirectory(filename) {
        return call('createDirectory', filename);
    }

    /**
     * @param {string} filename
     * @returns {Promise<void>}
     */
    rmrf(filename) {
        return call('rmrf', filename);
    }

    /**
     * @param {string} filename
     * @returns {Promise<string>}
     */
    async getParentPath(filename) {
        return (await this.getPathParts(filename)).parentPath;
    }

    getMounts() {
        return call('getMounts');
    }

    mount(path, target) {
        return call('mount', path, target);
    }

    unmount(path) {
        return call('unmount', path);
    }

    writeProcessOutput(data) {
        return call('writeProcessOutput', data);
    }

    writeProcessError(data) {
        return call('writeProcessError', data);
    }

    terminateApp(code = 0) {
        return call('terminateApp', code);
    }

    async onWindowClose(callback) {
        native.onClose(callback);
        await call('readyToClose');
    }

    reloadApp() {
        return window.location.reload();
    }

    compactWindow() {
        return call('compactWindow');
    }

    maximizeWindow() {
        return call('maximizeWindow');
    }

    setZoomFactor(factor) {
        return call('setZoomFactor', factor);
    }

    startFileWatch(id, filename) {
        return call('watchFile', id, filename);
    }

    stopFileWatch(id) {
        return call('unwatchFile', id);
    }

    onFileChange(callback) {
        return native.onFileChange(callback);
    }

    ready() {
        return native.ready();
    }

    onOpenFile(callback) {
        return native.onOpenFile(callback);
    }

    getSystemResources() {
        return call('getSystemResources');
    }

    runRenderJob(slot, job) {
        return call('runRenderJob', slot, job);
    }

    closeRenderWorkers() {
        return call('closeRenderWorkers');
    }

    onRenderProgress(callback) {
        return native.onRenderProgress(callback);
    }

    async serveRenderJobs(handler) {
        native.onRenderJob(async ({ id, job }) => {
            const report = value => {
                void call('reportRenderJobProgress', id, value).catch(() => {});
            };
            const failure = error => ({
                error: { message: error?.message ?? String(error), stack: error?.stack }
            });
            const outcome = await Promise.resolve()
                .then(() => handler(job, report))
                .then(value => ({ value }), failure);
            await call('finishRenderJob', id, outcome);
        });
        await call('renderWorkerReady');
    }
}

Object.assign(ElectronPlatformAdapter.prototype, createDesktopOperations(call));
