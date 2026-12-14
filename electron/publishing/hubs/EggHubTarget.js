import fs from 'node:fs/promises';
import path from 'node:path';

function buildResult(config, setCode) {
    const owner = config.owner || '';
    const repo = config.repo || (owner ? `${owner}.github.io` : '');
    const hubUrl = owner ? `https://${owner}.github.io` : '';
    const setUrl = hubUrl ? `${hubUrl}/sets/${setCode}` : '';
    const rebuildRepo = owner && repo ? { owner, repo } : null;
    return { hubUrl, setUrl, rebuildRepo };
}

export default class EggHubTarget {
    static id = 'egghub';

    static matches(hubConfig) {
        return hubConfig?.type === 'egghub';
    }

    constructor(hubConfig, { git }) {
        this.config = hubConfig;
        this.git = git;
    }

    async publish({ distDir, project }) {
        const repoDir = this.config.localRepoPath;
        if (!repoDir) throw new Error('Local EggHub repository folder is required.');
        const setCode = project.setCode || 'SET';
        const sourceDir = path.join(distDir, 'egghub', `${setCode}-files`);
        const destDir = path.join(repoDir, 'sets', `${setCode}-files`);
        await fs.mkdir(path.dirname(destDir), { recursive: true });
        await fs.cp(sourceDir, destDir, { recursive: true, force: true });
        await this.git.commit(repoDir, { message: `Publish ${setCode} to EggHub` });
        await this.git.sync(repoDir);
        return buildResult(this.config, setCode);
    }
}
