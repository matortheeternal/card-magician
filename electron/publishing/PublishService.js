import path from 'node:path';
import NetlifyHost from './hosts/NetlifyHost.js';
import CloudflarePagesHost from './hosts/CloudflarePagesHost.js';
import GitHubPagesHost from './hosts/GitHubPagesHost.js';
import CustomUrlHost from './hosts/CustomUrlHost.js';
import CardYardDistributedHub from './hubs/CardYardDistributedHub.js';
import CardYardMonorepoHub from './hubs/CardYardMonorepoHub.js';
import EggHubTarget from './hubs/EggHubTarget.js';
import {
    createRepoFromTemplate,
    enableGitHubPages,
    getLatestWorkflowRun,
    getRepoFile,
    putRepoFile
} from './GitHubApi.js';

const ASSET_HOSTS = [NetlifyHost, CloudflarePagesHost, GitHubPagesHost, CustomUrlHost];
const HUB_TARGETS = [CardYardDistributedHub, CardYardMonorepoHub, EggHubTarget];

function createStrategy(registry, config, context) {
    if (!config?.type || config.type === 'none') return null;
    const Strategy = registry.find(Candidate => Candidate.matches(config));
    if (!Strategy) throw new Error(`Unsupported publishing target: ${config.type}`);
    return new Strategy(config, context);
}

function buildYardConfig(owner, displayName, siteUrl, { title, description }) {
    const label = displayName || owner;
    return {
        title: title || `${label}'s Card Yard`,
        description: description || `Custom card sets by ${label}.`,
        baseUrl: siteUrl,
        disclaimer: 'This site is not affiliated with Wizards of the Coast.',
        sets: [],
        thumbnails: { enabled: true, width: 300 }
    };
}

export default class PublishService {
    constructor(credentials, git, { fetchImpl = fetch } = {}) {
        this.credentials = credentials;
        this.git = git;
        this.fetchImpl = fetchImpl;
    }

    get context() {
        return {
            credentials: this.credentials,
            git: this.git,
            fetchImpl: this.fetchImpl
        };
    }

    async publish({ projectDir, project, publishingConfig }) {
        const distDir = path.join(projectDir, 'dist');
        const host = createStrategy(
            ASSET_HOSTS,
            publishingConfig?.assetHost,
            this.context
        );
        const hub = createStrategy(
            HUB_TARGETS,
            publishingConfig?.hubTarget,
            this.context
        );
        if (!host && !hub) {
            throw new Error(
                'Configure an asset host or hub in Project Publishing settings first.'
            );
        }

        const hostResult = host
            ? await host.publish(distDir, { projectDir, project })
            : null;
        const hubResult = hub
            ? await hub.publish({ distDir, projectDir, project, hostResult })
            : null;

        return { hostResult, hubResult };
    }

    async writeYardJson(token, owner, repoName, yardConfig) {
        const existing = await getRepoFile(token, owner, repoName, 'yard.json', {
            fetchImpl: this.fetchImpl
        });
        await putRepoFile(token, owner, repoName, 'yard.json', {
            content: `${JSON.stringify(yardConfig, null, 2)}\n`,
            message: 'Configure Card Yard site',
            sha: existing?.sha || null,
            fetchImpl: this.fetchImpl
        });
    }

    async createCardYard({ name, title, description = '' }) {
        const token = await this.credentials.getToken('github');
        const account = await this.credentials.getAccount('github');
        if (!token || !account?.username)
            throw new Error('Connect your GitHub account in Publishing settings first.');
        const repoName = (name || 'card-yard').trim();
        const desc = description || `${title || repoName} — powered by Card Magician`;
        const created = await createRepoFromTemplate(token, {
            name: repoName,
            description: desc,
            fetchImpl: this.fetchImpl
        });
        const owner = created.owner?.login || account.username;
        const siteUrl = `https://${owner}.github.io/${repoName}`;
        const yardConfig = buildYardConfig(owner, account.displayName, siteUrl, {
            title,
            description
        });
        await this.writeYardJson(token, owner, repoName, yardConfig);
        await enableGitHubPages(token, owner, repoName, { fetchImpl: this.fetchImpl });
        return { owner, repo: repoName, siteUrl };
    }

    async getHubBuildStatus({ owner, repo }) {
        const token = await this.credentials.getToken('github');
        if (!token) return null;
        return getLatestWorkflowRun(token, owner, repo, { fetchImpl: this.fetchImpl });
    }
}
