import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { withArtBytes } from './artBytes.js';
import { mtgrrExecutable } from './mtgrrExecutable.js';

function readArgs(folder, provider) {
    const list = path.join(folder, 'images.txt');
    const art = path.join(folder, 'art');
    return { list, args: ['read', '--list', list, '--art', art, '--provider', provider] };
}

function exited(child) {
    return new Promise((resolve, reject) => {
        child.once('error', reject);
        child.once('close', resolve);
    });
}

export default class MtgrrReadJob {
    #child;
    #folder;
    #lines;
    #exit;
    #stderr = '';
    #expected;
    #received = 0;

    static async start(executable, imagePaths, options = {}, run = spawn) {
        const command = mtgrrExecutable(executable);
        const { provider = 'auto' } = options;
        const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'card-magician-mtgrr-'));
        const { list, args } = readArgs(folder, provider);
        await fs.writeFile(list, imagePaths.join('\n'));
        const stdio = ['ignore', 'pipe', 'pipe'];
        const child = run(command, args, { shell: false, stdio });
        return new MtgrrReadJob(child, folder, imagePaths.length);
    }

    constructor(child, folder, expected) {
        this.#child = child;
        this.#expected = expected;
        this.#folder = folder;
        this.#exit = exited(child);
        this.#exit.catch(() => {});
        child.stderr.on('data', chunk => { this.#stderr += chunk; });
        const lines = readline.createInterface({ input: child.stdout });
        this.#lines = lines[Symbol.asyncIterator]();
    }

    async next() {
        const { value, done } = await this.#lines.next();
        if (done) return this.#finish();
        this.#received++;
        return withArtBytes(JSON.parse(value));
    }

    async #finish() {
        const code = await this.#exit;
        if (code === 0 || this.#received === this.#expected) return null;
        const detail = this.#stderr.trim().split('\n').at(-1);
        throw new Error(detail || `mtgrr exited with code ${code}`);
    }

    async close() {
        if (this.#child.exitCode === null) this.#child.kill();
        await fs.rm(this.#folder, { recursive: true, force: true });
    }
}
