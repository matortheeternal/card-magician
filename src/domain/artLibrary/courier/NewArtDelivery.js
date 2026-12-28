import platform from '../../../shared/platformAdapter.js';
import ArtAsset from '../ArtAsset.js';
import { findFreePath } from '../operations/freePaths.js';
import { renderOrganizePath } from '../operations/organizePattern.js';
import ArtDelivery from './ArtDelivery.js';
import CourierSidecar from './CourierSidecar.js';

export default class NewArtDelivery extends ArtDelivery {
    static recognize() {
        return {};
    }

    get plannedPath() {
        const { organizePattern } = this.root;
        const { imageName } = this.delivery;
        if (!organizePattern) return imageName;
        const draft = new ArtAsset({ path: imageName, ...this.credits });
        return renderOrganizePath(organizePattern, draft);
    }

    async collect() {
        const path = await findFreePath(this.root, this.plannedPath, '');
        const target = await this.root.filePath(path);
        await platform.moveFile(this.delivery.imagePath, target);
        const sidecarTarget = CourierSidecar.sidecarPathOf(target);
        await platform.moveFile(this.delivery.sidecarPath, sidecarTarget);
        const { size, modifiedAt } = await platform.getStats(target);
        const asset = this.library.addFile(this.root, path, {
            size, modifiedAt, hash: this.hash, ...this.credits
        });
        return { isDuplicate: false, asset };
    }
}
