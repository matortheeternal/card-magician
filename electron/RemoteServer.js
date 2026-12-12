import fs from 'node:fs/promises';
import path from 'node:path';
import ServerApp from '../server/ServerApp.js';
import HttpServer from '../server/http/HttpServer.js';
import ServerConfig from '../server/config/ServerConfig.js';
import { getBaseUrl, getPairingUrl } from '../server/cli/pairingUrl.js';
import { getServerFiles, repositoryRoot } from '../server/serverPaths.js';
import {
    getTailscaleHostname, publishTailscaleServe, unpublishTailscaleServe
} from './TailscaleServe.js';

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 8787;

const defaultTailscale = {
    getHostname: getTailscaleHostname,
    publish: publishTailscaleServe,
    unpublish: unpublishTailscaleServe
};

function parsePort(value) {
    const port = Number(value);
    if (!Number.isInteger(port) || port < 1 || port > 65535)
        throw new Error('Port must be a whole number between 1 and 65535.');
    return port;
}

function normalizeConfig(raw) {
    return {
        host: typeof raw.host === 'string' && raw.host.trim()
            ? raw.host.trim() : DEFAULT_HOST,
        port: Number.isInteger(raw.port) ? raw.port : DEFAULT_PORT,
        publicUrl: typeof raw.publicUrl === 'string' ? raw.publicUrl.trim() : '',
        tailscaleEnabled: Boolean(raw.tailscaleEnabled),
        tailscalePath: typeof raw.tailscalePath === 'string'
            ? raw.tailscalePath.trim() : ''
    };
}

const changeSanitizers = {
    port: value => parsePort(value),
    host: value => String(value ?? '').trim() || DEFAULT_HOST,
    publicUrl: value => String(value ?? '').trim(),
    tailscaleEnabled: value => Boolean(value),
    tailscalePath: value => String(value ?? '').trim()
};

function sanitizeChanges(changes) {
    const patch = {};
    for (const [key, sanitize] of Object.entries(changeSanitizers)) {
        if (!Object.hasOwn(changes, key)) continue;
        patch[key] = sanitize(changes[key]);
    }
    return patch;
}

function defaultWebPath(environment) {
    if (environment.resourceMode === 'bundle')
        return path.join(repositoryRoot, 'web');
    return path.join(repositoryRoot, 'dist', 'web');
}

async function ensureWebBuild(webPath) {
    const entry = path.join(webPath, 'index.html');
    try {
        await fs.access(entry);
    } catch {
        throw new Error(
            `Web build not found at ${webPath}. Run "npm run build:web" first.`
        );
    }
}

async function listenWithFallback(server, port, host) {
    try {
        return await server.listen(port, host);
    } catch (error) {
        if (error.code !== 'EADDRINUSE' || port === 0) throw error;
        return server.listen(0, host);
    }
}

export default class RemoteServer {
    app = null;
    httpServer = null;
    runningUrl = '';
    tailscaleActive = false;
    tailscaleExecutable = '';

    constructor(environment, options = {}) {
        this.environment = environment;
        this.dataPath = options.dataPath
            ?? path.join(environment.paths.data, 'remote-server');
        this.webPath = options.webPath ?? defaultWebPath(environment);
        this.tailscale = options.tailscale ?? defaultTailscale;
        this.configFile = new ServerConfig(getServerFiles(this.dataPath).config);
    }

    async loadConfig() {
        return this.configFile.load();
    }

    async getStatus() {
        const raw = await this.loadConfig();
        return {
            running: Boolean(this.httpServer),
            url: this.runningUrl,
            tailscaleActive: this.tailscaleActive,
            config: normalizeConfig(raw)
        };
    }

    async updateConfig(changes = {}) {
        const patch = sanitizeChanges(changes);
        await fs.mkdir(this.dataPath, { recursive: true, mode: 0o700 });
        await this.configFile.update(current => ({ ...current, ...patch }));
        return normalizeConfig(await this.loadConfig());
    }

    defaultRoots(raw) {
        if (raw.roots?.length) return raw.roots;
        const projectsPath = this.environment.paths.projects;
        if (!projectsPath) return [];
        const name = path.basename(projectsPath) || 'Projects';
        return [{ name, path: projectsPath }];
    }

    async buildOverrides(raw) {
        const config = normalizeConfig(raw);
        const allowedHosts = [...(raw.allowedHosts ?? [])];
        let publicUrl = config.publicUrl;
        if (config.tailscaleEnabled) {
            if (!config.tailscalePath)
                throw new Error('Locate the Tailscale executable before enabling it.');
            const dnsName = await this.tailscale.getHostname(config.tailscalePath);
            if (!allowedHosts.includes(dnsName)) allowedHosts.push(dnsName);
            publicUrl = `https://${dnsName}`;
        }
        return {
            host: config.host,
            port: config.port,
            allowedHosts,
            publicUrl,
            roots: this.defaultRoots(raw),
            storagePath: this.environment.paths.data,
            extensionsPath: this.environment.paths.extensions,
            webPath: this.webPath
        };
    }

    async start() {
        if (this.httpServer) return this.getStatus();
        await ensureWebBuild(this.webPath);
        const raw = await this.loadConfig();
        const config = normalizeConfig(raw);
        const overrides = await this.buildOverrides(raw);
        const app = await ServerApp.create(this.dataPath, overrides);
        const server = new HttpServer(app);
        const address = await listenWithFallback(
            server, app.config.port, app.config.host
        );
        if (address && typeof address === 'object') app.config.port = address.port;
        try {
            if (config.tailscaleEnabled)
                await this.tailscale.publish(config.tailscalePath, app.config.port);
        } catch (error) {
            app.sessions.closeAll();
            await server.close();
            throw error;
        }
        this.app = app;
        this.httpServer = server;
        this.runningUrl = getBaseUrl(app.config);
        this.tailscaleActive = config.tailscaleEnabled;
        this.tailscaleExecutable = config.tailscaleEnabled ? config.tailscalePath : '';
        return this.getStatus();
    }

    async stop() {
        if (!this.httpServer) return this.getStatus();
        const { app, httpServer, tailscaleActive, tailscaleExecutable } = this;
        this.app = null;
        this.httpServer = null;
        this.runningUrl = '';
        this.tailscaleActive = false;
        this.tailscaleExecutable = '';
        if (tailscaleActive && tailscaleExecutable) {
            await this.tailscale.unpublish(tailscaleExecutable).catch(error => {
                console.warn('Failed to unpublish Tailscale Serve:', error);
            });
        }
        app.sessions.closeAll();
        await httpServer.close();
        return this.getStatus();
    }

    async createPairingCode() {
        if (!this.app)
            throw new Error('Start the server before creating a pairing code.');
        const invitation = await this.app.invitations.create();
        return {
            code: invitation.code,
            url: getPairingUrl(this.app.config, invitation.code),
            expiresAt: invitation.expiresAt
        };
    }
}
