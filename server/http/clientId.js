import HttpError from './HttpError.js';

const CLIENT_ID_PATTERN = /^[0-9a-f]{32}$/;

export function requireClientId(value) {
    if (!CLIENT_ID_PATTERN.test(value ?? ''))
        throw new HttpError(400, 'Missing client identifier');
    return value;
}
