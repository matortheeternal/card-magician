import { allowedOperations } from './operations.js';
import { decodeArgument, encodeResult } from './binaryCodec.js';

function unknownOperation() {
    const error = new Error('Invalid remote request');
    error.code = 'ACCESS_DENIED';
    return error;
}

export async function dispatch(context, name, args) {
    if (!Object.hasOwn(allowedOperations, name) || !Array.isArray(args))
        throw unknownOperation();
    const { pathAccess, run } = allowedOperations[name];
    const decoded = args.map(decodeArgument);
    for (const [index, access] of pathAccess.entries())
        await context.authorize(decoded[index], access);
    return encodeResult(await run(context, ...decoded));
}
