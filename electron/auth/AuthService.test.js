import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import CredentialStore from '../CredentialStore.js';
import AuthService from './AuthService.js';

function createMockCrypto() {
    return {
        isAvailable: () => true,
        encrypt: text => Buffer.from(text).toString('base64'),
        decrypt: encoded => Buffer.from(encoded, 'base64').toString('utf8')
    };
}

function mockResponse(status, body) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body
    };
}

describe('AuthService', () => {
    let tempDir;
    let credentials;

    beforeEach(async () => {
        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cm-auth-'));
        credentials = new CredentialStore(tempDir, { cryptoBackend: createMockCrypto() });
    });

    afterEach(async () => {
        await fs.rm(tempDir, { recursive: true, force: true });
    });

    it('connects GitHub using a token and persists the verified account', async () => {
        const fetchImpl = async () => mockResponse(200, {
            id: 42, login: 'mator', name: 'Mator', avatar_url: 'https://example.com/a.png'
        });
        const auth = new AuthService(credentials, { fetchImpl });
        const account = await auth.connectWithToken('github', 'ghp_123');
        assert.equal(account.username, 'mator');
        assert.equal(account.accountId, '42');
        assert.equal(await credentials.getToken('github'), 'ghp_123');
    });

    it('connects Cloudflare and captures the account id', async () => {
        const fetchImpl = async () => mockResponse(200, {
            success: true,
            result: [{ id: 'acc-99', name: 'Mator CF' }]
        });
        const auth = new AuthService(credentials, { fetchImpl });
        const account = await auth.connectWithToken('cloudflare', 'cf_secret');
        assert.equal(account.accountId, 'acc-99');
        assert.equal(account.username, 'Mator CF');
        assert.ok(auth.getCloudflareTokenUrl().includes('dash.cloudflare.com'));
    });

    it('completes GitHub device flow polling once authorized', async () => {
        const responses = [
            mockResponse(200, { error: 'authorization_pending' }),
            mockResponse(200, { access_token: 'gho_device' }),
            mockResponse(200, { id: 7, login: 'designer', name: 'Card Designer' })
        ];
        const fetchImpl = async () => responses.shift();
        const auth = new AuthService(credentials, { fetchImpl });

        const pending = await auth.pollGitHubDeviceFlow('dev-code', 'client-id');
        assert.equal(pending.status, 'pending');

        const done = await auth.pollGitHubDeviceFlow('dev-code', 'client-id');
        assert.equal(done.status, 'authorized');
        assert.equal(done.account.username, 'designer');
        assert.equal(await credentials.getToken('github'), 'gho_device');
    });
});
