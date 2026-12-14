import fs from 'node:fs/promises';
import path from 'node:path';

const BEGIN_MARKER = '# BEGIN Card Magician';
const END_MARKER = '# END Card Magician';
const MANAGED_BLOCK = /# BEGIN Card Magician[\s\S]*?# END Card Magician\n?/;

const BASE_IGNORES = [
    '.DS_Store',
    'Thumbs.db',
    '*.tmp',
    '*.bak'
];

function buildManagedBlock(ignoreDist) {
    const lines = [BEGIN_MARKER, ...BASE_IGNORES];
    if (ignoreDist) lines.push('dist/');
    lines.push(END_MARKER);
    return `${lines.join('\n')}\n`;
}

async function readExisting(filePath) {
    try {
        return await fs.readFile(filePath, 'utf8');
    } catch (error) {
        if (error.code === 'ENOENT') return '';
        throw error;
    }
}

function separatorFor(existing) {
    if (!existing) return '';
    return existing.endsWith('\n') ? '\n' : '\n\n';
}

export async function updateGitIgnore(repoDir, { ignoreDist = false } = {}) {
    const filePath = path.join(repoDir, '.gitignore');
    const existing = await readExisting(filePath);
    const block = buildManagedBlock(ignoreDist);
    if (MANAGED_BLOCK.test(existing)) {
        const updated = existing.replace(MANAGED_BLOCK, block);
        await fs.writeFile(filePath, updated, 'utf8');
        return filePath;
    }
    const separator = separatorFor(existing);
    await fs.writeFile(filePath, `${existing}${separator}${block}`, 'utf8');
    return filePath;
}
