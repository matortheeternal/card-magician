import fs from 'node:fs/promises';
import path from 'node:path';
import { kinds, validId } from './extensionMetadata.js';
import { statIfExists } from './ExtensionPaths.js';

async function searchableDirectory(directory) {
    const stat = await statIfExists(directory);
    return stat && stat.isDirectory() && !stat.isSymbolicLink();
}

export default class ExtensionInventory {
    extensions = new Map();
    warnings = [];

    async scan(environment) {
        for (const [type, [folder, manifest]] of Object.entries(kinds)) {
            const directory = path.join(environment.paths.extensions, folder);
            await this.visit(directory, { type, manifest });
        }
        return { extensions: [...this.extensions.values()], warnings: this.warnings };
    }

    async visit(directory, context) {
        if (!await searchableDirectory(directory)) return;
        if (await statIfExists(path.join(directory, context.manifest))) {
            await this.readExtension(directory, context);
            return;
        }
        const entries = await fs.readdir(directory, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory()) continue;
            await this.visit(path.join(directory, entry.name), context);
        }
    }

    async readExtension(directory, { type, manifest }) {
        try {
            const metadata = JSON.parse(await fs.readFile(
                path.join(directory, manifest), 'utf8'));
            if (!validId(metadata.id)) throw new Error('Invalid ID');
            this.add(metadata, type);
        } catch { this.warnings.push(`Could not read ${directory}`); }
    }

    add(metadata, type) {
        this.extensions.set(metadata.id, {
            id: metadata.id, type, metadata, version: metadata.version
        });
    }
}
