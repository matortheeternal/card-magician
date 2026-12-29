import platform from '../../../../shared/platformAdapter.js';
import { moveArtFile } from '../artFiles.js';
import { findFreePath } from '../freePaths.js';
import { renderOrganizePath } from '../organizePattern.js';
import ArtMove from './ArtMove.js';

export default class FileMove extends ArtMove {
    static recognize() {
        return {};
    }

    get plannedPath() {
        const { organizePattern } = this.root;
        if (!organizePattern) return this.asset.path;
        return renderOrganizePath(organizePattern, this.asset);
    }

    async apply() {
        const path = await findFreePath(this.root, this.plannedPath, '');
        const target = await this.root.filePath(path);
        await moveArtFile(await this.asset.filePath(), target);
        const stats = await platform.getStats(target);
        this.library.transfer(this.asset, this.root, path, stats);
    }
}
