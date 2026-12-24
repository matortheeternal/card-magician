import fs from 'node:fs';
import path from 'node:path';
import { createPackageNotice } from './packageNotice.js';
import { copyrightLines } from './copyrightLines.js';

const assetNotices = [{
    name: 'Bootstrap Icons',
    license: 'MIT',
    file: 'node_modules/@shoelace-style/shoelace/dist/assets/icons/LICENSE'
}, {
    name: 'Lucide',
    license: 'ISC',
    file: 'resources/icons/lucide-LICENSE'
}];

function createAssetNotice(rootDir, { name, license, file }) {
    const text = fs.readFileSync(path.join(rootDir, file), 'utf8');
    return { name, version: null, license, files: [{ name: path.basename(file), text }] };
}

function readPackage(dir) {
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    return { dir, manifest };
}

function toEntry({ name, version, license, files }) {
    return {
        name,
        version,
        license,
        copyrights: [...new Set(files.flatMap(file => copyrightLines(file.text)))],
        text: files.map(file => file.text.trim()).join('\n\n')
    };
}

function byName(a, b) {
    return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
}

export function collectThirdPartyNotices(rootDir, packageDirs) {
    const notices = [
        ...[...new Set(packageDirs)].map(readPackage).map(createPackageNotice),
        ...assetNotices.map(source => createAssetNotice(rootDir, source))
    ];
    return notices.sort(byName).map(toEntry);
}
