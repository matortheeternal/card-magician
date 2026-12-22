export const OUTPUT_FORMATS = [
    { id: 'jpeg', name: 'JPEG', type: 'image/jpeg', extensions: ['.jpg', '.jpeg'],
        hasQuality: true },
    { id: 'webp', name: 'WebP', type: 'image/webp', extensions: ['.webp'],
        hasQuality: true },
    { id: 'png', name: 'PNG', type: 'image/png', extensions: ['.png'],
        hasQuality: false }
];

export const LOSSLESS_FORMAT_ID = 'png';

export function outputFormat(id) {
    return OUTPUT_FORMATS.find(format => format.id === id) ?? null;
}

export function outputFormatOf(extension) {
    return OUTPUT_FORMATS.find(format => format.extensions.includes(extension)) ?? null;
}

export function formatExtension(format) {
    return format.extensions[0];
}
