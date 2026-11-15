import path from 'node:path';
import JsonFile from '../storage/JsonFile.js';
import { repositoryRoot } from '../serverPaths.js';

const DEFAULTS = {
    host: '127.0.0.1',
    port: 8787,
    allowedHosts: [],
    publicUrl: '',
    roots: [],
    extensionsPath: path.join(repositoryRoot, 'extensions'),
    webPath: path.join(repositoryRoot, 'dist', 'web')
};

export default class ServerConfig {
    constructor(filename) {
        this.file = new JsonFile(filename, {});
    }

    async load() {
        return { ...DEFAULTS, ...await this.file.read() };
    }

    update(change) {
        return this.file.update(change);
    }
}
