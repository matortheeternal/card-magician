export const OUTPUT_FORMATS = [
    { id: 'jpeg', name: 'JPEG', type: 'image/jpeg', extensions: ['.jpg', '.jpeg'],
        hasQuality: true },
    { id: 'webp', name: 'WebP', type: 'image/webp', extensions: ['.webp'],
        hasQuality: true },
    { id: 'png', name: 'PNG', type: 'image/png', extensions: ['.png'],
        hasQuality: false }
];

export const LOSSLESS_FORMAT_ID = 'png';

const LOSSLESS_SOURCE_EXTENSIONS = ['.png', '.bmp'];

export function isLosslessSource(extension) {
    return LOSSLESS_SOURCE_EXTENSIONS.includes(extension);
}

export function outputFormat(id) {
    return OUTPUT_FORMATS.find(format => format.id === id) ?? null;
}

export function outputFormatOf(extension) {
    return OUTPUT_FORMATS.find(format => format.extensions.includes(extension)) ?? null;
}

export function formatExtension(format) {
    return format.extensions[0];
}
