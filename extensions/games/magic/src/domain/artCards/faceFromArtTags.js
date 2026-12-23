import { landManaAbility } from './landManaAbility.js';

const COLOR_SYMBOLS = [
    ['white', 'W'], ['blue', 'U'], ['black', 'B'], ['red', 'R'], ['green', 'G']
];
const CARD_TYPES = [
    ['artifact', 'Artifact'], ['land', 'Land'], ['creature', 'Creature'],
    ['planeswalker', 'Planeswalker'], ['battle', 'Battle']
];
const ARTIFACT_SUBTYPES = [['equipment', 'Equipment'], ['vehicle', 'Vehicle']];
const RARITIES = ['mythic', 'rare', 'uncommon', 'common'];

function pick(pairs, tags) {
    return pairs.filter(([tag]) => tags.has(tag)).map(([, value]) => value);
}

function cardTypes(tags, subTypes) {
    const types = pick(CARD_TYPES, tags);
    if (subTypes.length && !types.includes('Artifact')) types.unshift('Artifact');
    return types;
}

function manaFields(types, colorSymbols, parseManaCost) {
    if (types.includes('Land')) return { rulesText: landManaAbility(colorSymbols) };
    if (!colorSymbols.length) return {};
    const cost = colorSymbols.map(symbol => `{${symbol}}`).join('');
    return { manaCost: parseManaCost(cost) };
}

export function faceFromArtTags(tagList, parseManaCost) {
    const tags = new Set(tagList);
    const subTypes = pick(ARTIFACT_SUBTYPES, tags);
    const types = cardTypes(tags, subTypes);
    const fields = {
        superType: types.join(' '),
        subType: subTypes.join(' '),
        rarity: RARITIES.find(rarity => tags.has(rarity)),
        ...manaFields(types, pick(COLOR_SYMBOLS, tags), parseManaCost)
    };
    return Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
}
