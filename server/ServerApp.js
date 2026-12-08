import fs from 'node:fs/promises';
import path from 'node:path';
import FileSystem from '../host/FileSystem.js';
import Storage from '../host/Storage.js';
import PathPolicy from './access/PathPolicy.js';
import AttemptLimiter from './auth/AttemptLimiter.js';
import DeviceStore from './auth/DeviceStore.js';
import PairingInvitations from './auth/PairingInvitations.js';
import ServerConfig from './config/ServerConfig.js';
import HostPolicy from './http/HostPolicy.js';
import ProjectLibrary from './projects/ProjectLibrary.js';
import SessionRegistry from './session/SessionRegistry.js';
import ServerLog from './ServerLog.js';
import { getServerFiles, repositoryRoot } from './serverPaths.js';

async function readVersion() {
    const metadata = await fs.readFile(path.join(repositoryRoot, 'package.json'), 'utf8');
    return JSON.parse(metadata).version;
}

export default class ServerApp {
    log = new ServerLog();
    sessions = new SessionRegistry();
    limiter = new AttemptLimiter();

    constructor({ paths, config, policy, version }) {
        Object.assign(this, { paths, config, policy, version });
        this.files = new FileSystem(paths.appData);
        this.storage = new Storage(config.storagePath ?? paths.appData);
        this.devices = new DeviceStore(paths.devices);
        this.invitations = new PairingInvitations(paths.invitations);
        this.hosts = new HostPolicy(config);
        this.projects = new ProjectLibrary(config.roots);
    }

    static async create(dataPath, overrides = {}) {
        const paths = getServerFiles(dataPath);
        await fs.mkdir(paths.appData, { recursive: true, mode: 0o700 });
        const config = { ...await new ServerConfig(paths.config).load(), ...overrides };
        const policy = await PathPolicy.create(paths.appData, [
            ...config.roots.map(root => ({ path: root.path, writable: true })),
            { path: paths.appData, writable: true },
            { path: config.extensionsPath, writable: false }
        ]);
        return new ServerApp({ paths, config, policy, version: await readVersion() });
    }

    get environment() {
        return {
            id: 'cardmagician',
            version: this.version,
            runtimeVersion: `server/node ${process.versions.node}`,
            isDevelopment: false,
            resourceMode: 'directory',
            args: [],
            capabilities: { installLocalPackages: false },
            paths: {
                extensions: path.resolve(this.config.extensionsPath),
                content: this.paths.appData,
                data: this.paths.appData,
                projects: this.config.roots[0]?.path
                    ? path.resolve(this.config.roots[0].path)
                    : ''
            }
        };
    }
}
