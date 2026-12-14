import {
    isUninitializedCard, isColorless, frontColors, isMulticolor,
    isArtifact, isLand, isBasicLand, isCreature
} from './helpers.js';
import { colorIndex } from './colors/colorOrder.js';

const mainRarities = [
    'common', 'uncommon', 'rare', 'mythic', 'land'
];

const numberingRules = [
    ({ card, colors, land }) => isUninitializedCard(card)
        || !colors.length && !land && !isArtifact(card),
    ({ monoColor }) => Boolean(monoColor),
    ({ colors, land }) => !land && colors.length > 1,
    ({ card, land }) => !land && isArtifact(card),
    ({ card, land }) => land && !isBasicLand(card),
    ({ card }) => isBasicLand(card),
    () => true
];

function numberingTraits(card) {
    const colors = frontColors(card);
    const land = isLand(card);
    const monoColor = !land && colors.length === 1 ? colors[0].char : null;
    return { card, colors, land, monoColor };
}

function colorRank({ monoColor }) {
    return monoColor ? colorIndex(monoColor) : 0;
}

const nameCollator = new Intl.Collator();

function collectorNumberKey(card) {
    const traits = numberingTraits(card);
    return {
        card,
        sortIndex: numberingRules.findIndex(rule => rule(traits)),
        colorRank: colorRank(traits),
        name: card.front.name || ''
    };
}

function compareCollectorNumberKeys(a, b) {
    return a.sortIndex - b.sortIndex || a.colorRank - b.colorRank
        || nameCollator.compare(a.name, b.name);
}

export function formatCollectorNumber(project, num, suffix = '') {
    if (project.collectorNumberFormat === 'static')
        return 'TEST';
    if (project.collectorNumberFormat === 'four')
        return num.toString().padStart(4, '0') + suffix;
    if (project.collectorNumberFormat === 'threeOutOf') {
        const current = num.toString().padStart(3, '0') + suffix;
        const max = project.cards.length.toString().padStart(3, '0');
        return `${current} / ${max}`;
    }
    return num.toString() + suffix;
}

function assignAutoNumber(card, faceKey, value) {
    const face = card[faceKey];
    if (face.autoCollectorNumber === value) return;
    face.autoCollectorNumber = value;
    changed(card, `${faceKey}.autoCollectorNumber`);
}

export function setAutoNumber(project, card, num) {
    const hasBack = Object.hasOwn(card, 'back');
    const frontSuffix = hasBack ? 'a' : '';
    assignAutoNumber(card, 'front', formatCollectorNumber(project, num, frontSuffix));
    if (!hasBack) return;
    assignAutoNumber(card, 'back', formatCollectorNumber(project, num, 'b'));
}

function sortAndNumber(project, cards) {
    if (!cards) return;
    const sortedKeys = cards.map(collectorNumberKey).sort(compareCollectorNumberKeys);
    for (const [i, { card }] of sortedKeys.entries())
        setAutoNumber(project, card, i + 1);
}

export function cardCodeSort(a, b) {
    const aCreature = isCreature(a);
    const bCreature = isCreature(b);
    if (aCreature && !bCreature) return -1;
    if (!aCreature && bCreature) return 1;
    const acmc = parseInt(a.front?.manaCost?.cmc) || 0;
    const bcmc = parseInt(b.front?.manaCost?.cmc) || 0;
    return acmc - bcmc;
}

export function getCardCodeCategory(card) {
    if (isLand(card)) return 'L';
    if (isArtifact(card) && !frontColors(card).length) return 'A';
    if (isColorless(card)) return 'C';
    if (isMulticolor(card)) return 'Z';
    return frontColors(card)[0]?.char.toUpperCase() ?? '?';
}

export function getCardCodeGroup(card) {
    const rarity = card?.front?.rarity || 'common';
    const prefix = rarity.slice(0, 1).toUpperCase();
    if (!mainRarities.includes(rarity)) return prefix;
    if (isBasicLand(card)) return 'L';
    return prefix + getCardCodeCategory(card);
}

export function computeCardCodes(cards) {
    const codes = new Map();
    const groups = Object.groupBy(cards, getCardCodeGroup);
    for (const [key, value] of Object.entries(groups)) {
        const sorted = [...value].sort(cardCodeSort);
        for (let i = 0; i < sorted.length; i++)
            codes.set(sorted[i], key + (i + 1).toString().padStart(2, '0'));
    }
    return codes;
}

function assignCardCode(key, card, index) {
    assignAutoNumber(card, 'front', key + index.toString().padStart(2, '0'));
}

function applyCardCodes(project) {
    const groups = Object.groupBy(project.cards, getCardCodeGroup);
    for (const [key, value] of Object.entries(groups)) {
        value.sort(cardCodeSort);
        for (let i = 0; i < value.length; i++)
            assignCardCode(key, value[i], i + 1);
    }
}

function applyCollectorNumbers(project) {
    const groups = Object.groupBy(project.cards, card => {
        const rarity = card.front?.rarity || 'common';
        return mainRarities.includes(rarity) ? 'extra' : 'main';
    });
    sortAndNumber(project, groups.main);
    sortAndNumber(project, groups.extra);
}

export function autoNumberCards(project) {
    const numberFn = project.collectorNumberFormat === 'cardCodes'
        ? applyCardCodes
        : applyCollectorNumbers;
    numberFn(project);
}
