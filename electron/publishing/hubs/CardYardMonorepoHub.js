import fs from 'node:fs/promises';
import path from 'node:path';
import { getRepoFile, putRepoFile } from '../GitHubApi.js';

const TRAILING_SLASHES = /\/+$/;

export default class CardYardMonorepoHub {
    static id = 'card-yard-monorepo';

    static matches(hubConfig) {
        return hubConfig?.type === 'card-yard-monorepo';
    }

    constructor(hubConfig, { credentials, fetchImpl = fetch }) {
        this.config = hubConfig;
        this.credentials = credentials;
        this.fetchImpl = fetchImpl;
    }

    async publish({ distDir, project }) {
        const token = await this.credentials.getToken('github');
        if (!token)
            throw new Error('Connect your GitHub account in Publishing settings first.');
        const { owner, repo } = this.config;
        if (!owner || !repo)
            throw new Error('Card Yard owner and repository are required.');
        const setCode = project.setCode || 'SET';
        const setJsonPath = path.join(distDir, 'web', 'set.json');
        const content = await fs.readFile(setJsonPath, 'utf8');
        const remotePath = `sets/${setCode}/set.json`;
        const existing = await getRepoFile(token, owner, repo, remotePath, {
            fetchImpl: this.fetchImpl
        });
        await putRepoFile(token, owner, repo, remotePath, {
            content,
            message: `Publish ${setCode} set data`,
            sha: existing?.sha || null,
            fetchImpl: this.fetchImpl
        });

        const hubUrl = (this.config.siteUrl || `https://${owner}.github.io/${repo}`)
            .replace(TRAILING_SLASHES, '');
        return {
            hubUrl,
            setUrl: `${hubUrl}/sets/${setCode}/`,
            rebuildRepo: { owner, repo }
        };
    }
}
