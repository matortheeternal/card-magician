const BINARY_TAG = '$binary';

export function decodeArgument(value) {
    const tagged = value !== null && typeof value === 'object'
        && typeof value[BINARY_TAG] === 'string';
    return tagged ? Buffer.from(value[BINARY_TAG], 'base64') : value;
}

export function encodeResult(value) {
    if (!(value instanceof Uint8Array)) return value;
    const bytes = Buffer.from(value.buffer, value.byteOffset, value.byteLength);
    return { [BINARY_TAG]: bytes.toString('base64') };
}
