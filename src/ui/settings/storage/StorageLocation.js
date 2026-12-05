import platform from '../../../shared/platformAdapter.js';

export default class StorageLocation {
    constructor({ id, label, description, root = 'data', segments = [] }) {
        this.id = id;
        this.label = label;
        this.description = description;
        this.root = root;
        this.segments = segments;
    }

    get action() {
        return null;
    }

    async path() {
        return platform.getJoinedPath(appEnvironment.paths[this.root], ...this.segments);
    }

    async measure() {
        return platform.getDiskUsage(await this.path());
    }
}
