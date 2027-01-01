import path from 'node:path';

export function mtgrrExecutable(executable) {
    if (typeof executable !== 'string' || !path.isAbsolute(executable))
        throw new TypeError('Locate the mtgrr executable in the mtgrr settings.');
    return executable;
}
