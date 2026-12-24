import { getPrimaryType } from '../cardTraits/cardTypes.js';

const WHITESPACE_PATTERN = /\s+/;

function nameTerm(name) {
    const text = (name ?? '').replaceAll('"', '').trim();
    return text ? `"${text}"` : '';
}

export function artSearchQuery(face) {
    const types = `${getPrimaryType(face)} ${face.subType ?? ''}`
        .toLowerCase()
        .split(WHITESPACE_PATTERN)
        .filter(Boolean);
    return [nameTerm(face.name), ...types.map(type => `t:${type}`)]
        .filter(Boolean)
        .join(' ');
}
