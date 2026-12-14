import fs from 'node:fs/promises';
import path from 'node:path';
import { checkGitAvailable, runGit } from './GitCli.js';
import { updateGitIgnore } from './GitIgnoreManager.js';
import { parsePorcelainStatus, summarizeChanges } from './SemanticChangeSummarizer.js';

const LOG_RECORD_SEP = '\x1e';
const LOG_FIELD_SEP = '\x1f';
const AHEAD_BEHIND_PATTERN = /^(\d+)\s+(\d+)$/;

function isGitHubUrl(url) {
    return typeof url === 'string' && url.includes('github.com');
}

function parseLogOutput(stdout) {
    if (!stdout.trim()) return [];
    return stdout.split(LOG_RECORD_SEP)
        .map(record => record.trim())
        .filter(Boolean)
        .map(record => {
            const [hash, shortHash, date, author, message] = record.split(LOG_FIELD_SEP);
            return { hash, shortHash, date, author, message };
        });
}

export default class GitService {
    constructor(credentials, { executable = 'git' } = {}) {
        this.credentials = credentials;
        this.executable = executable;
    }

    checkAvailability(executable = this.executable) {
        return checkGitAvailable(executable);
    }

    async tokenForRemote(remoteUrl) {
        if (!isGitHubUrl(remoteUrl)) return null;
        if (!this.credentials?.isAvailable?.()) return null;
        return this.credentials.getToken('github');
    }

    async isRepo(repoDir) {
        try {
            const stat = await fs.stat(path.join(repoDir, '.git'));
            return stat.isDirectory() || stat.isFile();
        } catch {
            return false;
        }
    }

    async getRemoteUrl(repoDir) {
        const result = await runGit(repoDir, ['remote', 'get-url', 'origin'], {
            executable: this.executable,
            allowFailure: true
        });
        return result.code === 0 ? result.stdout.trim() : '';
    }

    async getBranch(repoDir) {
        const result = await runGit(repoDir, ['symbolic-ref', '--short', 'HEAD'], {
            executable: this.executable,
            allowFailure: true
        });
        return result.code === 0 ? result.stdout.trim() : 'main';
    }

    async getAheadBehind(repoDir) {
        const result = await runGit(
            repoDir,
            ['rev-list', '--left-right', '--count', 'HEAD...@{u}'],
            { executable: this.executable, allowFailure: true }
        );
        if (result.code !== 0) return { ahead: 0, behind: 0 };
        const match = result.stdout.trim().match(AHEAD_BEHIND_PATTERN);
        if (!match) return { ahead: 0, behind: 0 };
        return { ahead: Number(match[1]), behind: Number(match[2]) };
    }

    async getStatus(repoDir) {
        if (!await this.isRepo(repoDir)) {
            return {
                isRepo: false,
                branch: '',
                remoteUrl: '',
                ahead: 0,
                behind: 0,
                changes: [],
                conflicts: [],
                summary: ''
            };
        }
        const [statusRes, branch, remoteUrl, counts] = await Promise.all([
            runGit(repoDir, ['status', '--porcelain=v1', '-z'], {
                executable: this.executable
            }),
            this.getBranch(repoDir),
            this.getRemoteUrl(repoDir),
            this.getAheadBehind(repoDir)
        ]);
        const changes = parsePorcelainStatus(statusRes.stdout);
        const conflicts = changes.filter(entry => entry.kind === 'conflict');
        return {
            isRepo: true,
            branch,
            remoteUrl,
            ahead: counts.ahead,
            behind: counts.behind,
            changes,
            conflicts,
            summary: summarizeChanges(changes)
        };
    }

    async init(repoDir, options = {}) {
        const { ignoreDist = false, author = null, initialCommit = true } = options;
        await runGit(repoDir, ['init', '-b', 'main'], { executable: this.executable });
        await updateGitIgnore(repoDir, { ignoreDist });
        if (!initialCommit) return this.getStatus(repoDir);
        const status = await this.getStatus(repoDir);
        if (status.changes.length)
            await this.commit(repoDir, { message: 'Initial checkpoint', author });
        return this.getStatus(repoDir);
    }

    async setRemote(repoDir, remoteUrl) {
        const existing = await this.getRemoteUrl(repoDir);
        const args = existing
            ? ['remote', 'set-url', 'origin', remoteUrl]
            : ['remote', 'add', 'origin', remoteUrl];
        await runGit(repoDir, args, { executable: this.executable });
        return remoteUrl;
    }

    async commit(repoDir, { message = '', author = null } = {}) {
        const status = await this.getStatus(repoDir);
        if (!status.changes.length) return { committed: false, summary: 'No changes' };
        const commitMessage = message.trim() || status.summary || 'Save checkpoint';
        await runGit(repoDir, ['add', '-A'], { executable: this.executable });
        await runGit(repoDir, ['commit', '-m', commitMessage], {
            executable: this.executable,
            author
        });
        return { committed: true, message: commitMessage };
    }

    async fetch(repoDir) {
        const remoteUrl = await this.getRemoteUrl(repoDir);
        if (!remoteUrl) return { fetched: false };
        const token = await this.tokenForRemote(remoteUrl);
        await runGit(repoDir, ['fetch', 'origin'], {
            executable: this.executable,
            token
        });
        return { fetched: true };
    }

    async sync(repoDir, { author = null } = {}) {
        const remoteUrl = await this.getRemoteUrl(repoDir);
        if (!remoteUrl) throw new Error('No remote repository is configured.');
        const token = await this.tokenForRemote(remoteUrl);
        const branch = await this.getBranch(repoDir);
        const pullResult = await runGit(
            repoDir,
            ['pull', '--no-rebase', 'origin', branch],
            { executable: this.executable, token, author, allowFailure: true }
        );
        const status = await this.getStatus(repoDir);
        if (status.conflicts.length)
            return { synced: false, conflicts: status.conflicts };
        const missingRemoteRef = pullResult.stderr.includes('couldn\'t find remote ref');
        if (pullResult.code !== 0 && !missingRemoteRef)
            throw new Error(pullResult.stderr.trim() || 'Pull failed.');
        await runGit(repoDir, ['push', '-u', 'origin', branch], {
            executable: this.executable,
            token
        });
        return { synced: true, conflicts: [] };
    }

    async getHistory(repoDir, limit = 30) {
        if (!await this.isRepo(repoDir)) return [];
        const fields = ['%H', '%h', '%aI', '%an', '%s'];
        const format = `${fields.join(LOG_FIELD_SEP)}${LOG_RECORD_SEP}`;
        const result = await runGit(
            repoDir,
            ['log', `-n`, String(limit), `--pretty=format:${format}`],
            { executable: this.executable, allowFailure: true }
        );
        if (result.code !== 0) return [];
        return parseLogOutput(result.stdout);
    }

    async restoreFile(repoDir, commitHash, filePath) {
        await runGit(repoDir, ['checkout', commitHash, '--', filePath], {
            executable: this.executable
        });
    }

    async restoreCheckpoint(repoDir, commitHash) {
        await runGit(repoDir, ['checkout', commitHash, '--', '.'], {
            executable: this.executable
        });
    }

    async getConflictVersions(repoDir, filePath) {
        const [oursRes, theirsRes] = await Promise.all([
            runGit(repoDir, ['show', `:2:${filePath}`], {
                executable: this.executable,
                allowFailure: true
            }),
            runGit(repoDir, ['show', `:3:${filePath}`], {
                executable: this.executable,
                allowFailure: true
            })
        ]);
        return {
            filePath,
            ours: oursRes.code === 0 ? oursRes.stdout : '',
            theirs: theirsRes.code === 0 ? theirsRes.stdout : ''
        };
    }

    async resolveConflict(repoDir, filePath, choice) {
        const flag = choice === 'theirs' ? '--theirs' : '--ours';
        await runGit(repoDir, ['checkout', flag, '--', filePath], {
            executable: this.executable
        });
        await runGit(repoDir, ['add', '--', filePath], {
            executable: this.executable
        });
    }

    updateGitIgnore(repoDir, options) {
        return updateGitIgnore(repoDir, options);
    }
}
