import {
    getRepoFile,
    putRepoFile,
    triggerRepositoryDispatch
} from '../GitHubApi.js';

const TRAILING_SLASHES = /\/+$/;

function buildSetEntry(hubConfig, hostResult, project) {
    if (hostResult?.siteUrl) {
        const base = hostResult.siteUrl.replace(TRAILING_SLASHES, '');
        return { type: 'url', manifestUrl: `${base}/web/set.json` };
    }
    if (hubConfig.projectRepo) return hubConfig.projectRepo;
    return { type: 'local', path: `sets/${project.setCode || 'SET'}` };
}

function entryKey(entry) {
    if (typeof entry === 'string') return `str:${entry}`;
    if (!entry || typeof entry !== 'object') return '';
    return `${entry.type}:${entry.manifestUrl || entry.repo || entry.path || ''}`;
}

export default class CardYardDistributedHub {
    static id = 'card-yard-distributed';

    static matches(hubConfig) {
        return hubConfig?.type === 'card-yard-distributed';
    }

    constructor(hubConfig, { credentials, fetchImpl = fetch }) {
        this.config = hubConfig;
        this.credentials = credentials;
        this.fetchImpl = fetchImpl;
    }

    async registerInYardJson(token, owner, repo, entry, project) {
        const existing = await getRepoFile(token, owner, repo, 'yard.json', {
            fetchImpl: this.fetchImpl
        });
        if (!existing) return;
        const yard = JSON.parse(existing.content);
        yard.sets = Array.isArray(yard.sets) ? yard.sets : [];
        const targetKey = entryKey(entry);
        if (yard.sets.some(item => entryKey(item) === targetKey)) return;
        yard.sets.push(entry);
        const label = project.setCode || project.title || '';
        await putRepoFile(token, owner, repo, 'yard.json', {
            content: `${JSON.stringify(yard, null, 2)}\n`,
            message: `Register set ${label}`.trim(),
            sha: existing.sha,
            fetchImpl: this.fetchImpl
        });
    }

    async publish({ project, hostResult }) {
        const token = await this.credentials.getToken('github');
        if (!token)
            throw new Error('Connect your GitHub account in Publishing settings first.');
        const { owner, repo } = this.config;
        if (!owner || !repo)
            throw new Error('Card Yard owner and repository are required.');

        const entry = buildSetEntry(this.config, hostResult, project);
        await this.registerInYardJson(token, owner, repo, entry, project);
        await triggerRepositoryDispatch(token, owner, repo, 'set-updated', {
            clientPayload: { setCode: project.setCode || '' },
            fetchImpl: this.fetchImpl
        });

        const hubUrl = (this.config.siteUrl || `https://${owner}.github.io/${repo}`)
            .replace(TRAILING_SLASHES, '');
        const setUrl = project.setCode ? `${hubUrl}/sets/${project.setCode}/` : hubUrl;
        return { hubUrl, setUrl, rebuildRepo: { owner, repo } };
    }
}
