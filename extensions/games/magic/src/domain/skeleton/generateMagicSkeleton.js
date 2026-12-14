import { ManaCost } from 'mana-scribe';
import { computeCardCodes } from '../autoNumber.js';
import { listCanonSets, loadCanonSetCards } from '../canonSets/canonSetSource.js';
import canonSetStats from '../canonSets/canonSetStats.json';
import MagicCard from '../../MagicCard.js';

const AUTO_TEMPLATE = 'auto';

function parseManaCost(value) {
    if (!value) return undefined;
    if (value instanceof ManaCost) return value;
    return ManaCost.parse(value);
}

function stripFace(face) {
    const stripped = { template: AUTO_TEMPLATE };
    if (face.rarity) stripped.rarity = face.rarity;
    if (face.superType) stripped.superType = face.superType;
    const manaCost = parseManaCost(face.manaCost);
    if (manaCost) stripped.manaCost = manaCost;
    if (face.colorOverride) stripped.colorOverride = face.colorOverride;
    return stripped;
}

export function stripCardForSkeleton(cardData) {
    const stripped = { front: stripFace(cardData.front ?? {}) };
    if (cardData.back) stripped.back = stripFace(cardData.back);
    return stripped;
}

export function buildMagicSkeletonData(setInfo, cardDataList) {
    const cards = cardDataList.map(data => new MagicCard(stripCardForSkeleton(data)));
    const codes = computeCardCodes(cards);
    const orderedCards = [...codes.keys()];
    for (const card of orderedCards)
        card.front.name = codes.get(card);
    return {
        name: setInfo.name || setInfo.code?.toUpperCase() || 'Magic Skeleton',
        game: 'magic',
        cards: orderedCards
    };
}

export const magicSkeletonGenerator = {
    async listSources() {
        const sets = await listCanonSets();
        return sets.map(set => ({
            ...set,
            stats: canonSetStats[set.code] ?? null
        }));
    },
    async generate(setInfo) {
        const cardData = await loadCanonSetCards(setInfo.code);
        return buildMagicSkeletonData(setInfo, cardData);
    }
};
