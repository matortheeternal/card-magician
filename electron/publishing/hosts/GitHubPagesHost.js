import { enableGitHubPages } from '../GitHubApi.js';

export default class GitHubPagesHost {
    static id = 'github-pages';

    static matches(hostConfig) {
        return hostConfig?.type === 'github-pages';
    }

    constructor(hostConfig, { credentials, git, fetchImpl = fetch }) {
        this.config = hostConfig;
        this.credentials = credentials;
        this.git = git;
        this.fetchImpl = fetchImpl;
    }

    async publish(_distDir, { projectDir }) {
        const token = await this.credentials.getToken('github');
        if (!token) {
            throw new Error(
                'Connect your GitHub account in Publishing settings first.'
            );
        }
        await this.git.updateGitIgnore(projectDir, { ignoreDist: false });
        await this.git.commit(projectDir, { message: 'Publish exported set files' });
        await this.git.sync(projectDir);
        if (this.config.owner && this.config.repo) {
            await enableGitHubPages(token, this.config.owner, this.config.repo, {
                fetchImpl: this.fetchImpl
            });
        }
        const isUserSite = this.config.repo?.toLowerCase()
            === `${this.config.owner?.toLowerCase()}.github.io`;
        const siteUrl = isUserSite
            ? `https://${this.config.owner}.github.io`
            : `https://${this.config.owner}.github.io/${this.config.repo}`;
        return { siteUrl, uploadedCount: 0, totalFiles: 0 };
    }
}
