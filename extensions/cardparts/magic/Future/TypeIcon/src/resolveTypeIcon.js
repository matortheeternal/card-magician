const ARTIFACT_TYPE = /\bartifact\b/i;
const CREATURE_TYPE = /\bcreature\b/i;
const ENCHANTMENT_TYPE = /\benchantment\b/i;
const INSTANT_TYPE = /\binstant\b/i;
const LAND_TYPE = /\bland\b/i;
const PLANESWALKER_TYPE = /\bplaneswalker\b/i;
const SORCERY_TYPE = /\bsorcery\b/i;

const CARD_TYPES = [
    ['artifact', ARTIFACT_TYPE],
    ['creature', CREATURE_TYPE],
    ['enchantment', ENCHANTMENT_TYPE],
    ['instant', INSTANT_TYPE],
    ['land', LAND_TYPE],
    ['planeswalker', PLANESWALKER_TYPE],
    ['sorcery', SORCERY_TYPE],
];

export default function resolveTypeIcon(superType = '') {
    const matches = [];
    for (const [type, pattern] of CARD_TYPES)
        if (pattern.test(superType)) matches.push(type);
    if (matches.length === 0) return 'none';
    if (matches.length > 1) return 'multitype';
    return matches[0];
}
