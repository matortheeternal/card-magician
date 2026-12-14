import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import CredentialStore from './CredentialStore.js';

function createMockCrypto(available = true) {
    return {
        isAvailable: () => available,
        encrypt: text => Buffer.from(`enc:${text}`).toString('base64'),
        decrypt: encoded => {
            const decoded = Buffer.from(encoded, 'base64').toString('utf8');
            return decoded.replace(/^enc:/, '');
        }
    };
}

describe('CredentialStore', () => {
    let tempDir;

    beforeEach(async () => {
        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cm-creds-'));
    });

    afterEach(async () => {
        await fs.rm(tempDir, { recursive: true, force: true });
    });

    it('stores encrypted tokens and exposes only safe account summaries', async () => {
        const store = new CredentialStore(tempDir, {
            cryptoBackend: createMockCrypto(true)
        });
        await store.setAccount(
            'github',
            { username: 'mator', displayName: 'Mator' },
            'gho_secret'
        );

        const accounts = await store.listAccounts();
        assert.equal(accounts.length, 1);
        assert.equal(accounts[0].provider, 'github');
        assert.equal(accounts[0].username, 'mator');
        assert.equal(accounts[0].encryptedToken, undefined);

        const raw = await fs.readFile(path.join(tempDir, 'credentials.enc.json'), 'utf8');
        assert.equal(raw.includes('gho_secret'), false);
        assert.equal(await store.getToken('github'), 'gho_secret');
    });

    it('removes stored accounts cleanly', async () => {
        const store = new CredentialStore(tempDir, {
            cryptoBackend: createMockCrypto(true)
        });
        await store.setAccount('netlify', { username: 'mator' }, 'nfp_token');
        assert.equal(await store.removeAccount('netlify'), true);
        assert.equal(await store.removeAccount('netlify'), false);
        assert.deepEqual(await store.listAccounts(), []);
        assert.equal(await store.getToken('netlify'), null);
    });

    it('refuses to write tokens when system encryption is unavailable', async () => {
        const store = new CredentialStore(tempDir, {
            cryptoBackend: createMockCrypto(false)
        });
        assert.equal(store.isAvailable(), false);
        await assert.rejects(
            () => store.setAccount('github', { username: 'mator' }, 'gho_secret'),
            error => error.code === 'ENCRYPTION_UNAVAILABLE'
        );
    });
});
