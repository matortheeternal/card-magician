import fs from 'node:fs/promises';
import path from 'node:path';

const MAX_LOG_ENTRY_LENGTH = 64 * 1024;

export default class OperationContext {
    constructor(app, device, clientId) {
        Object.assign(this, { app, device, clientId });
    }

    get files() {
        return this.app.files;
    }

    get storage() {
        return this.app.storage;
    }

    get projects() {
        return this.app.projects;
    }

    get mounts() {
        return this.app.sessions.mounts(this.device.id);
    }

    get channel() {
        return this.app.sessions.channel(this.device.id, this.clientId);
    }

    authorize(filename, access) {
        return this.app.policy.authorize(filename, access);
    }

    appendClientLog(line) {
        const entry = String(line).slice(0, MAX_LOG_ENTRY_LENGTH);
        return fs.appendFile(path.join(this.app.paths.appData, 'app.log'), entry);
    }
}
