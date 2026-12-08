import { CARD_TYPES, getCardTypes, isLand, isPermanent, isLegendary }
    from '../domain/cardTraits/cardTypes.js';
import { cardColors, combineCardColors } from './cardColors.js';
import { creatureStats } from './creatureStats.js';
import {
    countRulesWords, creatureTypes, nonCreatureSubtypes
} from './textAnalysis.js';
import { localizeStatisticsText } from './localization.js';
import { getReadingOrderHalves, getSubcardModels } from '../domain/cardModels.js';

export { CARD_TYPES };

export const COLORS = [
    { id: 'w', label: 'White', color: '#e8dca4' },
    { id: 'u', label: 'Blue', color: '#63b5ed' },
    { id: 'b', label: 'Black', color: '#b397ce' },
    { id: 'r', label: 'Red', color: '#ed8179' },
    { id: 'g', label: 'Green', color: '#75c79b' },
    { id: 'm', label: 'Multicolor', color: '#d9ad51' },
    { id: 'c', label: 'Colorless', color: '#aab4c0' }
];
export const RARITIES = ['common', 'uncommon', 'rare', 'mythic', 'special'];

function parseManaCost(cost, game) {
    if (typeof cost !== 'string') return cost;
    try {
        return game.ManaScribe.ManaCost.parse(cost);
    } catch {
        return { cmc: NaN };
    }
}

function getColorOverride(override) {
    return Array.isArray(override) ? override.join('') : override;
}

function getRarity(value) {
    const rarity = (value || 'common').toLowerCase();
    return RARITIES.includes(rarity) ? rarity : 'unknown';
}

function getManaValue(cost) {
    const value = cost ? Number(cost.cmc) : 0;
    return Number.isFinite(value) && value >= 0 ? value : null;
}

function hasArtCredit(face, project) {
    const credit = face.illustrator || project?.illustrator || '';
    return Boolean(String(credit).trim());
}

function uniqueValues(faces, valuesFor) {
    return [...new Set(faces.flatMap(valuesFor))];
}

function faceCost(face, game) {
    const cost = parseManaCost(face.manaCost, game);
    return {
        ...cardColors(cost, getColorOverride(face.colorOverride), game),
        manaValue: getManaValue(cost)
    };
}

function splitCost(parts, game) {
    const costs = parts.map(part => faceCost(part, game));
    const values = costs.map(cost => cost.manaValue);
    const manaValue = values.includes(null)
        ? null : values.reduce((sum, value) => sum + value, 0);
    return { ...combineCardColors(costs), manaValue };
}

export function cardRecord(card, game, project) {
    const face = card.front || {};
    const subcards = getSubcardModels(face);
    const split = Boolean(face.top && face.bottom);
    const parts = split ? getReadingOrderHalves(face) : subcards;
    const faces = split ? parts : [face, ...parts];
    const cost = split ? splitCost(parts, game) : faceCost(face, game);
    const types = uniqueValues(faces, getCardTypes);
    const body = faces.find(model => getCardTypes(model).includes('Creature'));
    const name = faces.map(model => model.name).filter(Boolean).join(' // ');
    const words = faces.map(model => countRulesWords(model.rulesText));
    const wordCount = words.reduce((total, count) => total + count, 0);
    return {
        ...cost,
        ...creatureStats(body, Boolean(body)),
        hasArtCredit: hasArtCredit(face, project),
        rarity: getRarity(face.rarity),
        types,
        isLand: faces.some(isLand),
        isPermanent: faces.some(isPermanent),
        isLegendary: faces.some(isLegendary),
        wordCount,
        creatureTypes: uniqueValues(faces, creatureTypes),
        nonCreatureSubtypes: uniqueValues(faces, nonCreatureSubtypes),
        name: name || localizeStatisticsText('Unnamed card')
    };
}
