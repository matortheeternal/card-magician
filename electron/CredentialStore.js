import fs from 'node:fs/promises';
import path from 'node:path';

const STORE_FILENAME = 'credentials.enc.json';
const STORE_VERSION = 1;

function createError(message, code) {
    const error = new Error(message);
    error.code = code;
    return error;
}

function createElectronCrypto(safeStorage) {
    return {
        isAvailable: () => Boolean(safeStorage?.isEncryptionAvailable?.()),
        encrypt: text => safeStorage.encryptString(text).toString('base64'),
        decrypt: encoded => safeStorage.decryptString(Buffer.from(encoded, 'base64'))
    };
}

export default class CredentialStore {
    constructor(dataDir, { safeStorage = null, cryptoBackend = null } = {}) {
        this.filePath = path.join(dataDir, STORE_FILENAME);
        this.crypto = cryptoBackend ?? createElectronCrypto(safeStorage);
    }

    isAvailable() {
        return this.crypto.isAvailable();
    }

    assertAvailable() {
        if (this.isAvailable()) return;
        throw createError(
            'System credential encryption is unavailable on this machine.',
            'ENCRYPTION_UNAVAILABLE'
        );
    }

    async readStore() {
        try {
            const raw = await fs.readFile(this.filePath, 'utf8');
            const parsed = JSON.parse(raw);
            if (parsed?.version !== STORE_VERSION || typeof parsed.entries !== 'object')
                return { version: STORE_VERSION, entries: {} };
            return parsed;
        } catch (error) {
            if (error.code === 'ENOENT')
                return { version: STORE_VERSION, entries: {} };
            throw error;
        }
    }

    async writeStore(store) {
        await fs.mkdir(path.dirname(this.filePath), { recursive: true });
        const serialized = JSON.stringify(store, null, 2);
        await fs.writeFile(this.filePath, serialized, { encoding: 'utf8', mode: 0o600 });
    }

    async listAccounts() {
        const store = await this.readStore();
        return Object.entries(store.entries).map(([provider, entry]) => ({
            provider,
            ...entry.account
        }));
    }

    async getAccount(provider) {
        const store = await this.readStore();
        const entry = store.entries[provider];
        if (!entry) return null;
        return { provider, ...entry.account };
    }

    async getToken(provider) {
        this.assertAvailable();
        const store = await this.readStore();
        const entry = store.entries[provider];
        if (!entry?.encryptedToken) return null;
        return this.crypto.decrypt(entry.encryptedToken);
    }

    async setAccount(provider, account, token) {
        this.assertAvailable();
        if (!token) throw createError('Token is required.', 'INVALID_TOKEN');
        const store = await this.readStore();
        store.entries[provider] = {
            account: {
                username: account.username ?? '',
                displayName: account.displayName ?? account.username ?? '',
                avatarUrl: account.avatarUrl ?? '',
                accountId: account.accountId ?? '',
                connectedAt: account.connectedAt ?? new Date().toISOString()
            },
            encryptedToken: this.crypto.encrypt(token)
        };
        await this.writeStore(store);
        return { provider, ...store.entries[provider].account };
    }

    async removeAccount(provider) {
        const store = await this.readStore();
        if (!Object.hasOwn(store.entries, provider)) return false;
        delete store.entries[provider];
        await this.writeStore(store);
        return true;
    }
}
