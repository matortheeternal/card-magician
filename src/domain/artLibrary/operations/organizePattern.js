import sanitize from 'sanitize-filename';

export const DEFAULT_ORGANIZE_PATTERN = '{artist}/{filename}{ext}';
const UNKNOWN = '_Unknown';
const TOKEN_PATTERN = /\{(\w+)\}/g;

function stem(asset) {
    return asset.filename.slice(0, asset.filename.length - asset.extension.length);
}

const TOKENS = {
    artist: asset => asset.artist,
    title: asset => asset.title || stem(asset),
    platform: asset => asset.platform,
    filename: stem,
    ext: asset => asset.extension,
    width: asset => String(asset.width || ''),
    height: asset => String(asset.height || '')
};

export const ORGANIZE_TOKENS = Object.keys(TOKENS);

function tokenValue(asset, name) {
    const value = TOKENS[name]?.(asset);
    if (value === undefined) return `{${name}}`;
    return value.trim() || UNKNOWN;
}

function renderSegment(segment, asset) {
    const text = segment.replace(TOKEN_PATTERN, (_, name) => tokenValue(asset, name));
    return sanitize(text, { replacement: '_' }).trim() || UNKNOWN;
}

export function renderOrganizePath(pattern, asset) {
    const segments = pattern.split('/').filter(segment => segment.trim());
    const path = segments.map(segment => renderSegment(segment, asset)).join('/');
    return path.toLowerCase().endsWith(asset.extension) ? path : path + asset.extension;
}
