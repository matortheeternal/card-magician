import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import CredentialStore from '../CredentialStore.js';
import PublishService from './PublishService.js';

function createMockCrypto() {
    return {
        isAvailable: () => true,
        encrypt: text => Buffer.from(text).toString('base64'),
        decrypt: encoded => Buffer.from(encoded, 'base64').toString('utf8')
    };
}

function jsonResponse(body, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        text: async () => JSON.stringify(body),
        json: async () => body
    };
}

function matchPublishRoute(url, options) {
    const method = options.method || 'GET';
    if (url.endsWith('/sites/site-1/deploys')) {
        const hashes = Object.values(JSON.parse(options.body).files);
        return jsonResponse({
            id: 'dep-1',
            ssl_url: 'https://tpa.netlify.app',
            required: hashes
        });
    }
    if (url.includes('/deploys/dep-1/files/')) return jsonResponse({});
    if (url.endsWith('/contents/yard.json') && method === 'GET') {
        const encoded = Buffer.from(JSON.stringify({ sets: [] })).toString('base64');
        return jsonResponse({ sha: 'sha-1', content: encoded });
    }
    if (url.endsWith('/contents/yard.json'))
        return jsonResponse({ commit: { sha: 'sha-2' } });
    if (url.endsWith('/dispatches'))
        return { ok: true, status: 204, text: async () => '' };
    throw new Error(`Unexpected URL: ${url}`);
}

function matchCreateYardRoute(url, options) {
    if (url.includes('/generate'))
        return jsonResponse({ owner: { login: 'mator' }, name: 'my-yard' });
    if (url.endsWith('/contents/yard.json') && (options.method || 'GET') === 'GET') {
        const content = Buffer.from('{}').toString('base64');
        return jsonResponse({ sha: 'abc', content });
    }
    if (url.endsWith('/contents/yard.json')) return jsonResponse({});
    if (url.endsWith('/pages')) return jsonResponse({});
    throw new Error(`Unexpected URL: ${url}`);
}

describe('PublishService', () => {
    let tempDir;
    let credentials;

    beforeEach(async () => {
        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cm-pub-'));
        credentials = new CredentialStore(tempDir, { cryptoBackend: createMockCrypto() });
        await credentials.setAccount('netlify', { username: 'mator' }, 'nfp_key');
        await credentials.setAccount(
            'github',
            { username: 'mator', displayName: 'Mator' },
            'gho_key'
        );
    });

    afterEach(async () => {
        await fs.rm(tempDir, { recursive: true, force: true });
    });

    it('uploads required files to Netlify and triggers Card Yard rebuild', async () => {
        const distDir = path.join(tempDir, 'project', 'dist');
        await fs.mkdir(path.join(distDir, 'web'), { recursive: true });
        await fs.writeFile(path.join(distDir, 'web', 'set.json'), '{"setCode":"TPA"}');

        const calls = [];
        const fetchImpl = async (url, options = {}) => {
            calls.push({ url, method: options.method || 'GET' });
            return matchPublishRoute(url, options);
        };

        const service = new PublishService(credentials, null, { fetchImpl });
        const result = await service.publish({
            projectDir: path.join(tempDir, 'project'),
            project: { setCode: 'TPA', title: 'The Pale Age' },
            publishingConfig: {
                assetHost: { type: 'netlify', siteId: 'site-1', siteName: 'tpa' },
                hubTarget: {
                    type: 'card-yard-distributed',
                    owner: 'mator',
                    repo: 'card-yard'
                }
            }
        });

        assert.equal(result.hostResult.uploadedCount, 1);
        assert.equal(result.hostResult.siteUrl, 'https://tpa.netlify.app');
        assert.equal(
            result.hubResult.setUrl,
            'https://mator.github.io/card-yard/sets/TPA/'
        );
        const dispatched = calls.some(
            call => call.url.endsWith('/dispatches') && call.method === 'POST'
        );
        assert.ok(dispatched);
    });

    it('creates a new Card Yard from the template repository', async () => {
        const fetchImpl = async (url, options = {}) => matchCreateYardRoute(url, options);
        const service = new PublishService(credentials, null, { fetchImpl });
        const created = await service.createCardYard({
            name: 'my-yard',
            title: 'My Yard'
        });
        assert.equal(created.siteUrl, 'https://mator.github.io/my-yard');
    });
});
