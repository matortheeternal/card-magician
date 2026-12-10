import semver from 'semver';
import { normalizeVersion } from './extensionMetadata.js';

const categories = {
    game: 'games', cardpart: 'cardparts', template: 'templates', exporter: 'exporters',
    cardskin: 'cardskins'
};

export default class ExtensionUpdate {
    constructor(row, release, { requested = false, requiredBy = [], error = null } = {}) {
        Object.assign(this, { row, release, requested, requiredBy, error });
    }

    get id() {
        return this.row.id;
    }

    get name() {
        return String(this.row.metadata?.label || this.row.metadata?.name || this.id);
    }

    get type() {
        return this.row.type;
    }

    get category() {
        return categories[this.type];
    }

    get installedVersion() {
        return normalizeVersion(this.row.installed?.version);
    }

    get version() {
        return this.release?.version ?? null;
    }

    get isBlocked() {
        return !!this.error;
    }

    get isNew() {
        return !this.installedVersion;
    }

    get isDependency() {
        return !this.requested && !this.isBlocked;
    }

    get isMajor() {
        if (this.isNew || !this.version) return false;
        return semver.major(this.version) > semver.major(this.installedVersion);
    }
}
