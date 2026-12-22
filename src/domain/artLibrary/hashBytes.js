function toHex(buffer) {
    return [...new Uint8Array(buffer)]
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
}

export async function hashBytes(bytes) {
    return toHex(await crypto.subtle.digest('SHA-256', bytes));
}
