import { spawn } from 'node:child_process';
import path from 'node:path';

const DEFAULT_TIMEOUT_MS = 15000;
const SERVE_ENABLE_URL_PATTERN = /https:\/\/login\.tailscale\.com\/f\/serve\S*/;

function validateExecutable(executable) {
    if (typeof executable !== 'string' || !path.isAbsolute(executable))
        throw new TypeError('Choose an absolute path to the Tailscale executable.');
}

function createServeNotEnabledError(url) {
    const error = new Error(
        `Tailscale Serve is not enabled on your tailnet. Enable it at ${url}`
    );
    error.code = 'TAILSCALE_SERVE_NOT_ENABLED';
    return error;
}

export function runTailscale(executable, args, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    validateExecutable(executable);
    return new Promise((resolve, reject) => {
        const child = spawn(executable, args, {
            shell: false,
            stdio: ['ignore', 'pipe', 'pipe']
        });
        let stdout = '';
        let stderr = '';
        let settled = false;

        const finish = (callback, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            callback(value);
        };

        const checkServePrompt = () => {
            const match = (stdout + stderr).match(SERVE_ENABLE_URL_PATTERN);
            if (!match) return;
            child.kill();
            finish(reject, createServeNotEnabledError(match[0]));
        };

        const timer = setTimeout(() => {
            child.kill();
            const detail = (stderr.trim() || stdout.trim());
            const message = detail
                ? `Tailscale timed out: ${detail}`
                : 'Tailscale timed out waiting for a response.';
            finish(reject, new Error(message));
        }, timeoutMs);

        child.stdout.on('data', chunk => {
            stdout += chunk;
            checkServePrompt();
        });
        child.stderr.on('data', chunk => {
            stderr += chunk;
            checkServePrompt();
        });
        child.once('error', error => finish(reject, error));
        child.once('close', code => {
            if (code === 0) return finish(resolve, stdout);
            const detail = stderr.trim() || stdout.trim() || `Exit code ${code}`;
            finish(reject, new Error(`Tailscale failed: ${detail}`));
        });
    });
}

export async function getTailscaleHostname(executable) {
    const output = await runTailscale(executable, ['status', '--json']);
    const status = JSON.parse(output);
    if (status.BackendState !== 'Running')
        throw new Error('Tailscale is not running on this computer.');
    const dnsName = status.Self?.DNSName?.replace(/\.$/, '');
    if (!dnsName)
        throw new Error('Tailscale MagicDNS is not enabled for this machine.');
    return dnsName;
}

export async function publishTailscaleServe(executable, port) {
    await runTailscale(executable, ['serve', '--bg', String(port)]);
}

export async function unpublishTailscaleServe(executable) {
    await runTailscale(executable, ['serve', '--https=443', 'off']);
}
