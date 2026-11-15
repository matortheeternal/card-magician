import path from 'node:path';

export function isInside(base, target) {
    const relative = path.relative(base, target);
    return relative === '' || (!relative.startsWith(`..${path.sep}`)
        && relative !== '..' && !path.isAbsolute(relative));
}
