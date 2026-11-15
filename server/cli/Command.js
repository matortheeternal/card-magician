import { getServerFiles } from '../serverPaths.js';
import ServerConfig from '../config/ServerConfig.js';

export default class Command {
    static command = '';
    static usage = '';
    static summary = '';

    constructor({ dataPath, options, positionals }) {
        Object.assign(this, { dataPath, options, positionals });
        this.paths = getServerFiles(dataPath);
        this.config = new ServerConfig(this.paths.config);
    }

    run() {
        throw new Error('run must be implemented');
    }
}
