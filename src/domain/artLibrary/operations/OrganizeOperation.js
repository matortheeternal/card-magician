import platform from '../../../shared/platformAdapter.js';
import LibraryOperation from './LibraryOperation.js';
import { renderOrganizePath } from './organizePattern.js';
import { claimFreePath, findFreePath, pathKey } from './freePaths.js';

export default class OrganizeOperation extends LibraryOperation {
    #taken = new Map();

    constructor(library, pattern) {
        super(library);
        this.pattern = pattern;
    }

    takenPaths(root) {
        if (!this.#taken.has(root)) {
            const paths = this.library.assetsOf(root).map(asset => pathKey(asset.path));
            this.#taken.set(root, new Set(paths));
        }
        return this.#taken.get(root);
    }

    planAsset(asset) {
        const taken = this.takenPaths(asset.root);
        const from = pathKey(asset.path);
        taken.delete(from);
        const to = claimFreePath(renderOrganizePath(this.pattern, asset), taken);
        if (pathKey(to) === from) {
            this.skipped.push({ asset, reason: 'unchanged' });
            return;
        }
        this.items.push({ asset, from: asset.path, to });
    }

    async apply({ asset, to }) {
        const { root } = asset;
        const target = await findFreePath(root, to, asset.path);
        await platform.moveFile(await asset.filePath(), await root.filePath(target));
        this.library.relocate(asset, target, asset);
    }
}
