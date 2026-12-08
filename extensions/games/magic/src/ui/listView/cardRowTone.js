import { getCardFaceColors } from '../../domain/ColorIdentity.js';
import { getCardModels } from '../../domain/cardModels.js';
import { isArtifact, isLand } from '../../domain/cardTraits/cardTypes.js';

function cardColorNames(models) {
    return new Set(models.flatMap(model => getCardFaceColors(model).map(c => c.name)));
}

function colorlessTone(models) {
    if (models.some(isLand)) return 'land';
    if (models.some(isArtifact)) return 'artifact';
    return 'colorless';
}

export default function cardRowTone(card) {
    const models = getCardModels(card);
    const colors = cardColorNames(models);
    if (colors.size > 1) return 'multicolor';
    if (colors.size === 1) return [...colors][0];
    return colorlessTone(models);
}
