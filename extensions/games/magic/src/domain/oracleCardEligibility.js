import { getCardFaces } from './cardModels.js';

const ARCHETYPE_TEMPLATE = 'magic/M20/Archetypes';
const AD_RARITY = 'ad';

export const eligibilityFields = ['template', 'rarity'];

function isExcludedFace(face) {
    return face.template === ARCHETYPE_TEMPLATE || face.rarity === AD_RARITY;
}

export function isOracleCard(card) {
    return !getCardFaces(card).some(isExcludedFace);
}
