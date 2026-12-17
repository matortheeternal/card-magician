import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const STDERR_TAIL_LINES = 15;
const LINE_SPLIT = /\r?\n/;

export function expandHome(filePath) {
    if (typeof filePath !== 'string') return '';
    const trimmed = filePath.trim();
    if (trimmed === '~') return os.homedir();
    if (trimmed.startsWith('~/') || trimmed.startsWith('~\\'))
        return path.join(os.homedir(), trimmed.slice(2));
    return trimmed;
}

async function isDirectory(target) {
    try {
        return (await fs.stat(target)).isDirectory();
    } catch {
        return false;
    }
}

async function isFile(target) {
    try {
        return (await fs.stat(target)).isFile();
    } catch {
        return false;
    }
}

export async function resolveMtgrrPaths(mtgrrFolder) {
    const expanded = expandHome(mtgrrFolder);
    if (!expanded) {
        throw new Error(
            'MTGRR folder is not configured. Set it in Application Settings.'
        );
    }
    const folder = path.resolve(expanded);
    if (!await isDirectory(folder))
        throw new Error(`MTGRR folder not found: ${folder}`);
    const python = path.join(folder, '.venv', 'bin', 'python');
    if (!await isFile(python))
        throw new Error(`MTGRR Python executable not found: ${python}`);
    const script = path.join(folder, 'pipeline', 'read.py');
    if (!await isFile(script))
        throw new Error(`MTGRR reader script not found: ${script}`);
    return { folder, python, script };
}

function parseProgressLine(line) {
    if (!line.startsWith('{')) return null;
    try {
        const parsed = JSON.parse(line);
        if (parsed && typeof parsed.done === 'number' && typeof parsed.total === 'number')
            return { done: parsed.done, total: parsed.total };
    } catch {
        return null;
    }
    return null;
}

function formatFailure(code, signal, stderrLines) {
    const status = code !== null ? `exit code ${code}` : `signal ${signal}`;
    const tail = stderrLines.slice(-STDERR_TAIL_LINES).join('\n').trim();
    return tail
        ? `MTGRR failed (${status}):\n${tail}`
        : `MTGRR failed (${status}).`;
}

function spawnReader(python, args, onProgress) {
    return new Promise((resolve, reject) => {
        const child = spawn(python, args, {
            shell: false,
            stdio: ['ignore', 'ignore', 'pipe']
        });
        const stderrLines = [];
        let buffer = '';

        const handleLine = rawLine => {
            const line = rawLine.trim();
            if (!line) return;
            const progress = parseProgressLine(line);
            if (progress) {
                onProgress?.(progress);
                return;
            }
            stderrLines.push(line);
            if (stderrLines.length > STDERR_TAIL_LINES * 2)
                stderrLines.splice(0, stderrLines.length - STDERR_TAIL_LINES);
        };

        child.stderr.setEncoding('utf8');
        child.stderr.on('data', chunk => {
            buffer += chunk;
            const lines = buffer.split(LINE_SPLIT);
            buffer = lines.pop() ?? '';
            for (const line of lines) handleLine(line);
        });
        child.once('error', reject);
        child.once('close', (code, signal) => {
            if (buffer) handleLine(buffer);
            if (code === 0) {
                resolve();
                return;
            }
            reject(new Error(formatFailure(code, signal, stderrLines)));
        });
    });
}

export async function runMtgrr(mtgrrFolder, imagePaths, onProgress) {
    if (!Array.isArray(imagePaths) || imagePaths.length === 0) return '';
    const { python, script } = await resolveMtgrrPaths(mtgrrFolder);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-mtgrr-'));
    const outFile = path.join(tempDir, 'out.jsonl');
    try {
        const args = [script, ...imagePaths, '--out', outFile, '--progress'];
        await spawnReader(python, args, onProgress);
        return await fs.readFile(outFile, 'utf8');
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
    }
}
