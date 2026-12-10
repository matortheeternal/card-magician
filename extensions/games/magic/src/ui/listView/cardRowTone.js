import { getCardFaceColors } from '../../domain/ColorIdentity.js';
import { getCardModels } from '../../domain/cardModels.js';
import { isArtifact, isLand } from '../../domain/cardTraits/cardTypes.js';

function cardColorKeys(models) {
    return new Set(models.flatMap(model => getCardFaceColors(model).map(c => c.char)));
}

function colorlessTone(models) {
    if (models.some(isLand)) return 'land';
    if (models.some(isArtifact)) return 'artifact';
    return 'colorless';
}

export default function cardRowTone(card, colors) {
    const models = getCardModels(card);
    const keys = cardColorKeys(models);
    if (keys.size > 1) return colors.multicolor.tone;
    if (keys.size === 1) return colors.get([...keys][0])?.tone;
    return colorlessTone(models);
}
