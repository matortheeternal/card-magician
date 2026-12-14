import {
    pollGitHubDeviceToken,
    startGitHubDeviceFlow,
    verifyGitHubToken
} from './GitHubAuth.js';
import {
    runNetlifyPkceFlow,
    verifyNetlifyToken
} from './NetlifyAuth.js';
import {
    getCloudflareTokenUrl,
    verifyCloudflareToken
} from './CloudflareAuth.js';

const TOKEN_VERIFIERS = {
    github: verifyGitHubToken,
    netlify: verifyNetlifyToken,
    cloudflare: verifyCloudflareToken
};

export default class AuthService {
    constructor(credentials, { openExternal = null, fetchImpl = fetch } = {}) {
        this.credentials = credentials;
        this.openExternal = openExternal;
        this.fetchImpl = fetchImpl;
    }

    isEncryptionAvailable() {
        return this.credentials.isAvailable();
    }

    listAccounts() {
        return this.credentials.listAccounts();
    }

    disconnect(provider) {
        return this.credentials.removeAccount(provider);
    }

    getCloudflareTokenUrl() {
        return getCloudflareTokenUrl();
    }

    async connectWithToken(provider, token) {
        const verify = TOKEN_VERIFIERS[provider];
        if (!verify) throw new Error(`Unsupported provider: ${provider}`);
        const trimmed = String(token ?? '').trim();
        if (!trimmed) throw new Error('Access token is required.');
        const account = await verify(trimmed, { fetchImpl: this.fetchImpl });
        return this.credentials.setAccount(provider, account, trimmed);
    }

    startGitHubDeviceFlow(clientId) {
        return startGitHubDeviceFlow({ clientId, fetchImpl: this.fetchImpl });
    }

    async pollGitHubDeviceFlow(deviceCode, clientId) {
        const result = await pollGitHubDeviceToken({
            clientId,
            deviceCode,
            fetchImpl: this.fetchImpl
        });
        if (result.status !== 'authorized') return result;
        const account = await verifyGitHubToken(result.token, {
            fetchImpl: this.fetchImpl
        });
        const saved = await this.credentials.setAccount('github', account, result.token);
        return { status: 'authorized', account: saved };
    }

    async startNetlifyLogin(clientId) {
        if (!this.openExternal)
            throw new Error('External browser launcher is not available.');
        const token = await runNetlifyPkceFlow({
            clientId,
            openExternal: this.openExternal,
            fetchImpl: this.fetchImpl
        });
        const account = await verifyNetlifyToken(token, { fetchImpl: this.fetchImpl });
        return this.credentials.setAccount('netlify', account, token);
    }
}
