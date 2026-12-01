import { ipcMain } from 'electron';
import path from 'node:path';

const SUPPPORTED_EXTENSIONS = ['.cmproj', '.cmpkg'];

export default class FileOpener {
    mainWindow = null;
    rendererReady = false;
    pendingFiles = [];

    constructor() {
        ipcMain.on('renderer-ready', () => this.flush());
    }

    attach(mainWindow) {
        this.mainWindow = mainWindow;
    }

    get ready() {
        return this.rendererReady
            && !this.mainWindow.isDestroyed();
    }

    open(filePath) {
        if (!this.ready) {
            this.pendingFiles.push(filePath);
            return;
        }
        this.mainWindow.webContents.send('open-file', filePath);
    }

    getFilePathsFromArgs(argv, workingDir) {
        return argv
            .filter(arg => !arg.startsWith('-'))
            .map(arg => path.resolve(workingDir, arg))
            .filter(file => {
                const ext = path.extname(file).toLowerCase();
                return SUPPPORTED_EXTENSIONS.includes(ext);
            });
    }

    openFileArgs(
        argv = process.argv.slice(1),
        workingDir = process.cwd()
    ) {
        const filePaths = this.getFilePathsFromArgs(argv, workingDir);
        for (const filePath of filePaths) this.open(filePath);
    }

    flush() {
        this.rendererReady = true;
        for (const filePath of this.pendingFiles.splice(0))
            this.open(filePath);
    }
}
