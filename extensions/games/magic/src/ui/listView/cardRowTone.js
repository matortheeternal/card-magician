import { getCardFaceColors } from '../../domain/ColorIdentity.js';
import { getCardModels } from '../../domain/cardModels.js';
import { isArtifact, isLand } from '../../domain/cardTraits/cardTypes.js';
import { customColorTone } from './customRowTones.js';
import './cardRowTones.css';

export { updateCustomRowTones } from './customRowTones.js';

const builtInTones = { w: 'white', u: 'blue', b: 'black', r: 'red', g: 'green' };

function cardColorKeys(models) {
    return new Set(models.flatMap(model => getCardFaceColors(model).map(c => c.char)));
}

function colorTone(colorKey) {
    return builtInTones[colorKey] ?? customColorTone(colorKey);
}

function colorlessTone(models) {
    if (models.some(isLand)) return 'land';
    if (models.some(isArtifact)) return 'artifact';
    return 'colorless';
}

export default function cardRowTone(card) {
    const models = getCardModels(card);
    const colors = cardColorKeys(models);
    if (colors.size > 1) return 'multicolor';
    if (colors.size === 1) return colorTone([...colors][0]);
    return colorlessTone(models);
}
