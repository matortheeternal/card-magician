import { METADATA_FIELDS } from '../ArtAsset.js';

const SIDECAR_FORMAT = 'art-courier';
const SUPPORTED_VERSION = 1;
const SIDECAR_SUFFIX = '.json';

function parseJson(text) {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

function isSupported(data) {
    return data?.format === SIDECAR_FORMAT
        && Number.isInteger(data.version)
        && data.version <= SUPPORTED_VERSION;
}

export default class CourierSidecar {
    constructor(data) {
        this.data = data;
    }

    static isSidecarName(name) {
        return name.toLowerCase().endsWith(SIDECAR_SUFFIX);
    }

    static imageNameOf(sidecarName) {
        return sidecarName.slice(0, -SIDECAR_SUFFIX.length);
    }

    static sidecarPathOf(imagePath) {
        return `${imagePath}${SIDECAR_SUFFIX}`;
    }

    static parse(text) {
        const data = parseJson(text);
        return isSupported(data) ? new CourierSidecar(data) : null;
    }

    get credits() {
        const credits = {};
        for (const field of METADATA_FIELDS) {
            const value = this.data[field];
            if (typeof value === 'string' && value.trim()) credits[field] = value.trim();
        }
        return credits;
    }
}
