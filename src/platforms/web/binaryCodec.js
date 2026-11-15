const BINARY_TAG = '$binary';

function isBinary(value) {
    return value instanceof ArrayBuffer || ArrayBuffer.isView(value);
}

function toBytes(value) {
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
}

function bytesToBase64(bytes) {
    const chunks = [];
    const chunkSize = 0x8000;
    for (let offset = 0; offset < bytes.length; offset += chunkSize)
        chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + chunkSize)));
    return btoa(chunks.join(''));
}

function base64ToBuffer(base64) {
    const text = atob(base64);
    const bytes = new Uint8Array(text.length);
    for (let index = 0; index < text.length; index++)
        bytes[index] = text.charCodeAt(index);
    return bytes.buffer;
}

export function encodeValue(value) {
    if (!isBinary(value)) return value;
    return { [BINARY_TAG]: bytesToBase64(toBytes(value)) };
}

export function decodeValue(value) {
    const tagged = value !== null && typeof value === 'object'
        && typeof value[BINARY_TAG] === 'string';
    return tagged ? base64ToBuffer(value[BINARY_TAG]) : value;
}
