import fs from 'node:fs/promises';

async function withPng({ file, ...entry }) {
    if (!file) return entry;
    return { ...entry, png: await fs.readFile(file) };
}

export async function withArtBytes(record) {
    if (!record.art) return record;
    return { ...record, art: await Promise.all(record.art.map(withPng)) };
}
