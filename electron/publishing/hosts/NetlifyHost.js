import fs from 'node:fs/promises';
import { collectDistFiles, hashFile } from '../distFiles.js';

const API_BASE = 'https://api.netlify.com/api/v1';

async function netlifyJson(token, endpoint, config = {}) {
    const { method = 'GET', body = null, fetchImpl = fetch } = config;
    const headers = {
        'Authorization': `Bearer ${token}`,
        'User-Agent': 'card-magician'
    };
    const options = { method, headers };
    if (body !== null) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    const response = await fetchImpl(`${API_BASE}${endpoint}`, options);
    const data = await response.json();
    if (!response.ok)
        throw new Error(data?.message || `Netlify HTTP ${response.status}`);
    return data;
}

async function buildFileManifest(distDir) {
    const files = await collectDistFiles(distDir);
    const manifest = {};
    const filesByHash = new Map();
    for (const file of files) {
        const sha1 = await hashFile(file.fullPath, 'sha1');
        manifest[`/${file.relPath}`] = sha1;
        const list = filesByHash.get(sha1) ?? [];
        list.push(file);
        filesByHash.set(sha1, list);
    }
    return { files, manifest, filesByHash };
}

export default class NetlifyHost {
    static id = 'netlify';

    static matches(hostConfig) {
        return hostConfig?.type === 'netlify';
    }

    constructor(hostConfig, { credentials, fetchImpl = fetch }) {
        this.config = hostConfig;
        this.credentials = credentials;
        this.fetchImpl = fetchImpl;
    }

    async ensureSite(token) {
        if (this.config.siteId) {
            const fallback = `https://${this.config.siteName}.netlify.app`;
            return {
                siteId: this.config.siteId,
                siteUrl: this.config.siteUrl || fallback
            };
        }
        const created = await netlifyJson(token, '/sites', {
            method: 'POST',
            body: this.config.siteName ? { name: this.config.siteName } : {},
            fetchImpl: this.fetchImpl
        });
        return {
            siteId: created.id,
            siteUrl: created.ssl_url || created.url
        };
    }

    async uploadFile(token, deployId, relPath, fullPath) {
        const bytes = await fs.readFile(fullPath);
        const encoded = relPath.split('/').map(encodeURIComponent).join('/');
        const response = await this.fetchImpl(
            `${API_BASE}/deploys/${deployId}/files/${encoded}`,
            {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/octet-stream'
                },
                body: bytes
            }
        );
        if (!response.ok) {
            const msg = `Netlify upload failed for ${relPath} (HTTP ${response.status})`;
            throw new Error(msg);
        }
    }

    async uploadRequired(token, deploy, filesByHash) {
        let uploadedCount = 0;
        for (const requiredHash of deploy.required || []) {
            for (const file of filesByHash.get(requiredHash) || []) {
                await this.uploadFile(token, deploy.id, file.relPath, file.fullPath);
                uploadedCount += 1;
            }
        }
        return uploadedCount;
    }

    async publish(distDir) {
        const token = await this.credentials.getToken('netlify');
        if (!token)
            throw new Error('Connect your Netlify account in Publishing settings first.');
        const { files, manifest, filesByHash } = await buildFileManifest(distDir);
        const { siteId, siteUrl } = await this.ensureSite(token);
        const deploy = await netlifyJson(token, `/sites/${siteId}/deploys`, {
            method: 'POST',
            body: { files: manifest },
            fetchImpl: this.fetchImpl
        });
        const uploadedCount = await this.uploadRequired(token, deploy, filesByHash);
        return {
            siteId,
            siteUrl: deploy.ssl_url || siteUrl,
            uploadedCount,
            totalFiles: files.length
        };
    }
}
