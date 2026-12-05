const BYTES_PER_UNIT = 1024;
const UNITS = ['B', 'KB', 'MB', 'GB'];

export function formatByteSize(bytes) {
    let value = bytes;
    let unitIndex = 0;
    while (value >= BYTES_PER_UNIT && unitIndex < UNITS.length - 1) {
        value /= BYTES_PER_UNIT;
        unitIndex++;
    }
    const digits = unitIndex === 0 ? 0 : 1;
    return `${value.toFixed(digits)} ${UNITS[unitIndex]}`;
}
