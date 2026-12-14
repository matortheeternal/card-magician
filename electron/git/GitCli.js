import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const MAX_BUFFER = 16 * 1024 * 1024;

const INSTALL_URLS = {
    win32: 'https://git-scm.com/download/win',
    darwin: 'https://git-scm.com/download/mac',
    linux: 'https://git-scm.com/download/linux'
};

export function getGitInstallUrl(platform = process.platform) {
    return INSTALL_URLS[platform] || 'https://git-scm.com/downloads';
}

function buildAuthArgs(token) {
    if (!token) return [];
    const encoded = Buffer.from(`x-access-token:${token}`).toString('base64');
    return ['-c', `http.extraheader=AUTHORIZATION: basic ${encoded}`];
}

function buildAuthorArgs(author) {
    const args = [];
    if (author?.name) args.push('-c', `user.name=${author.name}`);
    if (author?.email) args.push('-c', `user.email=${author.email}`);
    return args;
}

function failureResult(error) {
    return {
        code: typeof error.code === 'number' ? error.code : 1,
        stdout: error.stdout || '',
        stderr: error.stderr || error.message
    };
}

function wrapGitError(error, commandName) {
    const detail = (error.stderr || error.message || '').trim();
    const wrapped = new Error(detail || `git ${commandName} failed`);
    wrapped.code = error.code;
    return wrapped;
}

export async function runGit(cwd, args, options = {}) {
    const {
        executable = 'git',
        token = null,
        author = null,
        allowFailure = false
    } = options;
    const fullArgs = [...buildAuthArgs(token), ...buildAuthorArgs(author), ...args];
    try {
        const result = await execFileAsync(executable, fullArgs, {
            cwd,
            maxBuffer: MAX_BUFFER,
            windowsHide: true,
            env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
        });
        return { code: 0, stdout: result.stdout, stderr: result.stderr };
    } catch (error) {
        if (allowFailure) return failureResult(error);
        throw wrapGitError(error, args[0]);
    }
}

export async function checkGitAvailable(executable = 'git') {
    const result = await runGit(process.cwd(), ['--version'], {
        executable,
        allowFailure: true
    });
    if (result.code !== 0)
        return { available: false, version: '', installUrl: getGitInstallUrl() };
    return {
        available: true,
        version: result.stdout.trim(),
        installUrl: getGitInstallUrl()
    };
}
