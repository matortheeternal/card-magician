import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { renameWithRetry } from './atomicFile.js';
import { hashFile } from './imageFolder.js';

async function sameFile(source, target) {
    const missing = () => null;
    const [a, b] = await Promise.all([fs.stat(source), fs.stat(target).catch(missing)]);
    return Boolean(b) && a.dev === b.dev && a.ino === b.ino;
}

async function clone(source, temporary) {
    await fs.copyFile(source, temporary, fs.constants.COPYFILE_FICLONE_FORCE);
    return 'clone';
}

async function link(source, temporary) {
    await fs.link(source, temporary);
    return 'link';
}

async function createShare(source, temporary) {
    try {
        return await clone(source, temporary);
    } catch {
        await fs.rm(temporary, { force: true });
    }
    try {
        return await link(source, temporary);
    } catch {
        return null;
    }
}

export async function shareFile(source, target, hash) {
    if (path.resolve(source) === path.resolve(target)) return null;
    if (await hashFile(source) !== hash) return null;
    if (await sameFile(source, target)) return 'already';
    await fs.mkdir(path.dirname(target), { recursive: true });
    const name = `.${path.basename(target)}.${randomUUID()}.tmp`;
    const temporary = path.join(path.dirname(target), name);
    try {
        const method = await createShare(source, temporary);
        if (method) await renameWithRetry(temporary, target);
        return method;
    } finally {
        await fs.rm(temporary, { force: true });
    }
}
