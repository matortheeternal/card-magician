import { constants } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import updater from 'electron-updater';
import AppImageUpdater from './AppImageUpdater.js';

const linuxPackages = new Map([
    ['deb', updater.DebUpdater],
    ['rpm', updater.RpmUpdater]
]);

async function linuxUpdater() {
    const image = process.env.APPIMAGE;
    if (image && path.isAbsolute(image)) {
        await access(path.dirname(image), constants.W_OK);
        return new ApplicationUpdates(new AppImageUpdater(), 'appimage');
    }
    const marker = path.join(process.resourcesPath, 'package-type');
    const type = await readFile(marker, 'utf8').catch(error => {
        if (error.code !== 'ENOENT') throw error;
    });
    const PackageUpdater = linuxPackages.get(type?.trim());
    if (PackageUpdater) return new ApplicationUpdates(new PackageUpdater(), type.trim());
}

export async function createApplicationUpdates() {
    if (process.platform === 'linux') return linuxUpdater();
    const extension = process.platform === 'darwin' ? 'zip' : 'exe';
    return new ApplicationUpdates(updater.autoUpdater, extension);
}

class ApplicationUpdates {
    #check;
    #download;
    #version;
    #downloaded = false;

    constructor(autoUpdater, extension) {
        this.updater = autoUpdater;
        this.extension = extension;
        autoUpdater.autoDownload = false;
        autoUpdater.autoInstallOnAppQuit = false;
        autoUpdater.disableWebInstaller = true;
        autoUpdater.on('error', error => {
            console.error('Application update failed:', error);
        });
    }

    async check() {
        this.#check ??= this.checkAvailable().finally(() => { this.#check = null; });
        await this.#check;
        if (!this.#version) return;
        return { version: this.#version, downloaded: this.#downloaded };
    }

    async checkAvailable() {
        if (this.#version) return;
        const result = await this.updater.checkForUpdates();
        if (!result?.isUpdateAvailable) return;
        const { files, version } = result.updateInfo;
        if (files.some(file => file.url.toLowerCase().endsWith(`.${this.extension}`)))
            this.#version = version;
    }

    async download() {
        if (!this.#version)
            throw new Error('No application update is available.');
        if (this.#downloaded) return;
        this.#download ??= this.downloadUpdate().finally(() => {
            this.#download = null;
        });
        await this.#download;
    }

    async downloadUpdate() {
        const files = await this.updater.downloadUpdate();
        if (files.length === 0 && process.platform !== 'darwin')
            throw new Error('No application update was downloaded.');
        this.#downloaded = true;
    }

    requestInstall(lifecycle) {
        if (!this.#downloaded)
            throw new Error('Download the application update first.');
        lifecycle.requestUpdateInstall(() => this.install());
    }

    install() {
        return new Promise((_resolve, reject) => {
            this.updater.once('error', reject);
            try {
                this.updater.quitAndInstall();
            } catch (error) {
                this.updater.removeListener('error', reject);
                reject(error);
            }
        });
    }
}
