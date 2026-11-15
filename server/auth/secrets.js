import { createHash, randomBytes, randomInt } from 'node:crypto';

const PAIRING_ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const PAIRING_CODE_LENGTH = 12;
const PAIRING_GROUP_PATTERN = /.{4}/g;
const NON_ALPHANUMERIC_PATTERN = /[^A-Z0-9]/g;

export function createToken() {
    return randomBytes(32).toString('base64url');
}

export function hashSecret(secret) {
    return createHash('sha256').update(secret).digest('hex');
}

export function createPairingCode() {
    let code = '';
    for (let index = 0; index < PAIRING_CODE_LENGTH; index++)
        code += PAIRING_ALPHABET[randomInt(PAIRING_ALPHABET.length)];
    return code.match(PAIRING_GROUP_PATTERN).join('-');
}

export function normalizePairingCode(code) {
    return String(code ?? '').toUpperCase().replace(NON_ALPHANUMERIC_PATTERN, '');
}
