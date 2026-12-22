import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const IMAGE_EXTENSIONS = new Set([
    '.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.bmp'
]);
const SKIPPED_FILE_CODES = ['ENOENT', 'EACCES', 'EPERM'];

function isHidden(relativePath) {
    return relativePath.split('/').some(part => part.startsWith('.'));
}

function isImageFile(entry) {
    return entry.isFile()
        && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase());
}

async function describeImage(folder, entry) {
    const absolute = path.join(entry.parentPath, entry.name);
    const relativePath = path.relative(folder, absolute).replaceAll(path.sep, '/');
    if (isHidden(relativePath)) return null;
    try {
        const stats = await fs.stat(absolute);
        return { path: relativePath, size: stats.size, modifiedAt: stats.mtimeMs };
    } catch (error) {
        if (SKIPPED_FILE_CODES.includes(error.code)) return null;
        throw error;
    }
}

export async function scanImageFolder(folder) {
    const entries = await fs.readdir(folder, { withFileTypes: true, recursive: true });
    const images = await Promise.all(
        entries.filter(isImageFile).map(entry => describeImage(folder, entry))
    );
    return images.filter(Boolean);
}

export function hashFile(filename) {
    return new Promise((resolve, reject) => {
        const hash = createHash('sha256');
        createReadStream(filename)
            .on('data', chunk => hash.update(chunk))
            .on('error', reject)
            .on('end', () => resolve(hash.digest('hex')));
    });
}
