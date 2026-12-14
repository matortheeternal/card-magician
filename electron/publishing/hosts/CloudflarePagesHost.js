import fs from 'node:fs/promises';
import path from 'node:path';
import { collectDistFiles, hashFile } from '../distFiles.js';

const API_BASE = 'https://api.cloudflare.com/client/v4';
const UPLOAD_BATCH_SIZE = 20;

const MIME_TYPES = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.json': 'application/json',
    '.txt': 'text/plain',
    '.svg': 'image/svg+xml'
};

function mimeFor(filePath) {
    return MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function assertCfOk(response, payload) {
    if (response.ok && payload.success !== false) return;
    const msg = payload.errors?.[0]?.message || `Cloudflare HTTP ${response.status}`;
    throw new Error(msg);
}

async function cfJson(token, endpoint, config = {}) {
    const { method = 'GET', body = null, fetchImpl = fetch } = config;
    const headers = { 'Authorization': `Bearer ${token}` };
    const options = { method, headers };
    if (body !== null) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    const response = await fetchImpl(`${API_BASE}${endpoint}`, options);
    const payload = await response.json();
    assertCfOk(response, payload);
    return payload.result;
}

async function buildAssetIndex(distDir) {
    const files = await collectDistFiles(distDir);
    const manifest = {};
    const filesByHash = new Map();
    for (const file of files) {
        const hash = (await hashFile(file.fullPath, 'sha256')).slice(0, 32);
        manifest[`/${file.relPath}`] = hash;
        filesByHash.set(hash, file);
    }
    return { files, manifest, filesByHash };
}

export default class CloudflarePagesHost {
    static id = 'cloudflare-pages';

    static matches(hostConfig) {
        return hostConfig?.type === 'cloudflare-pages';
    }

    constructor(hostConfig, { credentials, fetchImpl = fetch }) {
        this.config = hostConfig;
        this.credentials = credentials;
        this.fetchImpl = fetchImpl;
    }

    async ensureProject(token, accountId, projectName) {
        const url = `/accounts/${accountId}/pages/projects/${projectName}`;
        try {
            await cfJson(token, url, { fetchImpl: this.fetchImpl });
        } catch {
            await cfJson(token, `/accounts/${accountId}/pages/projects`, {
                method: 'POST',
                body: { name: projectName, production_branch: 'main' },
                fetchImpl: this.fetchImpl
            });
        }
    }

    async uploadMissing(jwt, missingHashes, filesByHash) {
        const payload = [];
        for (const hash of missingHashes) {
            const file = filesByHash.get(hash);
            if (!file) continue;
            const bytes = await fs.readFile(file.fullPath);
            payload.push({
                key: hash,
                value: bytes.toString('base64'),
                metadata: { contentType: mimeFor(file.relPath) },
                base64: true
            });
        }
        for (let i = 0; i < payload.length; i += UPLOAD_BATCH_SIZE) {
            await cfJson(jwt, '/pages/assets/upload', {
                method: 'POST',
                body: payload.slice(i, i + UPLOAD_BATCH_SIZE),
                fetchImpl: this.fetchImpl
            });
        }
        return payload.length;
    }

    async createDeployment(token, accountId, projectName, manifest) {
        const form = new FormData();
        form.append('manifest', JSON.stringify(manifest));
        const projectPath = `/accounts/${accountId}/pages/projects/${projectName}`;
        const url = `${API_BASE}${projectPath}/deployments`;
        const response = await this.fetchImpl(url, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: form
        });
        assertCfOk(response, await response.json());
    }

    async publish(distDir) {
        const token = await this.credentials.getToken('cloudflare');
        const account = await this.credentials.getAccount('cloudflare');
        if (!token || !account?.accountId) {
            throw new Error(
                'Connect your Cloudflare account in Publishing settings first.'
            );
        }
        const { projectName } = this.config;
        if (!projectName) throw new Error('Cloudflare Pages project name is required.');

        await this.ensureProject(token, account.accountId, projectName);
        const { files, manifest, filesByHash } = await buildAssetIndex(distDir);
        const base = `/accounts/${account.accountId}/pages/projects/${projectName}`;
        const { jwt } = await cfJson(token, `${base}/upload-token`, {
            fetchImpl: this.fetchImpl
        });
        const missing = await cfJson(jwt, '/pages/assets/check-missing', {
            method: 'POST',
            body: { hashes: [...filesByHash.keys()] },
            fetchImpl: this.fetchImpl
        });
        const uploadedCount = await this.uploadMissing(jwt, missing || [], filesByHash);
        await this.createDeployment(token, account.accountId, projectName, manifest);
        return {
            projectName,
            siteUrl: `https://${projectName}.pages.dev`,
            uploadedCount,
            totalFiles: files.length
        };
    }
}
