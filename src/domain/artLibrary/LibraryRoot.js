import platform from '../../shared/platformAdapter.js';
import ConversionProfile from './operations/ConversionProfile.js';

const PATH_SEPARATORS = /[\\/]+/;
const TRAILING_SEPARATORS = /\/+$/;

function lastPathSegment(path) {
    return path.split(PATH_SEPARATORS).filter(Boolean).at(-1) ?? path;
}

function encodePath(relativePath) {
    return relativePath.split('/').map(encodeURIComponent).join('/');
}

function normalizedFolder(path) {
    return path.replaceAll('\\', '/').replace(TRAILING_SEPARATORS, '');
}

export default class LibraryRoot {
    isOffline = false;
    isInbox = false;

    constructor({
        id, path, name, ignoredPaths = [], policy = null, organizePattern = null
    }) {
        this.id = id ?? crypto.randomUUID();
        this.path = path;
        this.name = name ?? lastPathSegment(path);
        this.ignoredPaths = ignoredPaths;
        this.policy = ConversionProfile.load(policy);
        this.organizePattern = organizePattern;
    }

    get mountUrl() {
        return `/art-root-${this.id}`;
    }

    fileUrl(relativePath) {
        return `${this.mountUrl}/${encodePath(relativePath)}`;
    }

    filePath(relativePath) {
        return platform.getJoinedPath(this.path, relativePath);
    }

    async creditsFor() {
        return {};
    }

    isIgnored(relativePath) {
        return this.ignoredPaths.some(ignored => {
            return relativePath === ignored || relativePath.startsWith(`${ignored}/`);
        });
    }

    ignore(relativePath) {
        if (this.isIgnored(relativePath)) return;
        this.ignoredPaths.push(relativePath);
    }

    overlaps(path) {
        const own = normalizedFolder(this.path);
        const other = normalizedFolder(path);
        return own === other
            || other.startsWith(`${own}/`)
            || own.startsWith(`${other}/`);
    }

    save() {
        const data = {
            id: this.id, path: this.path, name: this.name,
            ignoredPaths: this.ignoredPaths
        };
        if (this.policy) data.policy = this.policy.save();
        if (this.organizePattern) data.organizePattern = this.organizePattern;
        return data;
    }
}
