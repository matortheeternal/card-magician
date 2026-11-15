import { decodeValue, encodeValue } from './binaryCodec.js';

export const CLIENT_HEADER = 'X-Card-Magician-Client';

function createError({ message, code }) {
    const error = new Error(message);
    error.code = code;
    return error;
}

async function readBody(response) {
    try {
        return await response.json();
    } catch {
        return {};
    }
}

export default class RpcClient {
    constructor(endpoint, clientId) {
        this.endpoint = endpoint;
        this.clientId = clientId;
    }

    get headers() {
        return { 'Content-Type': 'application/json', [CLIENT_HEADER]: this.clientId };
    }

    async call(operation, ...args) {
        const response = await fetch(this.endpoint, {
            method: 'POST',
            credentials: 'same-origin',
            headers: this.headers,
            body: JSON.stringify({ operation, args: args.map(encodeValue) })
        });
        const result = await readBody(response);
        if (result.error) throw createError(result.error);
        if (!response.ok) throw this.createHttpError(response);
        return decodeValue(result.value);
    }

    createHttpError(response) {
        const code = response.status === 401 ? 'UNAUTHORIZED' : `HTTP_${response.status}`;
        const message = `Server request failed (${response.status})`;
        return createError({ message, code });
    }
}
