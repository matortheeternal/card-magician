const FORMAT_NAMES = {
    '.jpg': 'JPEG',
    '.jpeg': 'JPEG',
    '.png': 'PNG',
    '.webp': 'WebP',
    '.gif': 'GIF',
    '.avif': 'AVIF',
    '.bmp': 'BMP'
};

export const METADATA_FIELDS = ['title', 'artist', 'platform', 'sourceUrl'];
export const ART_IMAGE_EXTENSIONS = Object.keys(FORMAT_NAMES);

function defaults() {
    return {
        size: 0, modifiedAt: 0, hash: null, perceptualHash: null, centerHash: null,
        width: 0, height: 0, tags: [],
        title: '', artist: '', platform: '', sourceUrl: ''
    };
}

export default class ArtAsset {
    constructor(data) {
        Object.assign(this, defaults(), data);
        this.id ??= crypto.randomUUID();
        this.addedAt ??= Date.now();
    }

    static fromScan(root, scanned) {
        return new this({ rootId: root.id, path: scanned.path, size: scanned.size,
            modifiedAt: scanned.modifiedAt });
    }

    get filename() {
        return this.path.slice(this.path.lastIndexOf('/') + 1);
    }

    get displayName() {
        return this.filename;
    }

    get folder() {
        const separator = this.path.lastIndexOf('/');
        return separator < 0 ? '' : this.path.slice(0, separator);
    }

    get extension() {
        const dot = this.filename.lastIndexOf('.');
        return dot < 0 ? '' : this.filename.slice(dot).toLowerCase();
    }

    get stem() {
        return this.filename.slice(0, this.filename.length - this.extension.length);
    }

    get format() {
        return FORMAT_NAMES[this.extension] ?? this.extension.slice(1).toUpperCase();
    }

    get location() {
        return this.root ? `${this.root.name}/${this.path}` : this.path;
    }

    get imageUrl() {
        return this.root.fileUrl(this.path);
    }

    filePath() {
        return this.root.filePath(this.path);
    }

    get needsIndexing() {
        return !this.hash || !this.width || !this.centerHash;
    }

    get isUntagged() {
        return this.tags.length === 0;
    }

    get isUncredited() {
        return !this.artist.trim();
    }

    matchesScan(scanned) {
        return this.size === scanned.size && this.modifiedAt === scanned.modifiedAt;
    }

    updateFromScan(scanned) {
        this.size = scanned.size;
        this.modifiedAt = scanned.modifiedAt;
        this.hash = null;
        this.perceptualHash = null;
        this.centerHash = null;
        this.width = 0;
        this.height = 0;
    }

    moveTo(scanned) {
        this.path = scanned.path;
        this.size = scanned.size;
        this.modifiedAt = scanned.modifiedAt;
    }

    hasTag(tag) {
        return this.tags.includes(tag);
    }

    save() {
        const data = {
            id: this.id, path: this.path, size: this.size,
            modifiedAt: this.modifiedAt, hash: this.hash,
            perceptualHash: this.perceptualHash, centerHash: this.centerHash,
            width: this.width, height: this.height,
            addedAt: this.addedAt, tags: this.tags
        };
        for (const field of METADATA_FIELDS)
            if (this[field]) data[field] = this[field];
        return data;
    }
}
