import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

async function walkDir(rootDir, relDir, results) {
    const entries = await fs.readdir(path.join(rootDir, relDir), { withFileTypes: true });
    for (const entry of entries) {
        const relPath = relDir ? `${relDir}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            await walkDir(rootDir, relPath, results);
            continue;
        }
        if (!entry.isFile()) continue;
        const fullPath = path.join(rootDir, relPath);
        const stat = await fs.stat(fullPath);
        results.push({ relPath, fullPath, size: stat.size });
    }
}

export async function collectDistFiles(distDir) {
    const results = [];
    try {
        await walkDir(distDir, '', results);
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }
    return results;
}

export async function hashFile(filePath, algorithm = 'sha1') {
    const bytes = await fs.readFile(filePath);
    return crypto.createHash(algorithm).update(bytes).digest('hex');
}
