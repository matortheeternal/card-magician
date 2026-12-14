import { frontColors, isCreature } from '../helpers.js';
import { getCardCodeCategory } from '../autoNumber.js';

function cardBucketKey(card) {
    const rarity = card?.front?.rarity || 'common';
    return `${rarity}:${getCardCodeCategory(card)}`;
}

function colorSignature(card) {
    return frontColors(card)
        .map(color => color.char.toUpperCase())
        .sort()
        .join('');
}

function cardCmc(card) {
    return Number(card?.front?.manaCost?.cmc) || 0;
}

function pairPenalty(card, slot) {
    const colorMismatch = colorSignature(card) === colorSignature(slot) ? 0 : 1;
    const creatureMismatch = isCreature(card) === isCreature(slot) ? 0 : 1;
    const cmcDiff = Math.abs(cardCmc(card) - cardCmc(slot));
    return [colorMismatch, creatureMismatch, cmcDiff];
}

function comparePairs(a, b) {
    return a.penalty[0] - b.penalty[0]
        || a.penalty[1] - b.penalty[1]
        || a.penalty[2] - b.penalty[2]
        || a.slotIndex - b.slotIndex
        || a.cardIndex - b.cardIndex;
}

function matchBucket(cards, slots) {
    const pairs = [];
    for (let cardIndex = 0; cardIndex < cards.length; cardIndex++) {
        for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
            pairs.push({
                cardIndex,
                slotIndex,
                penalty: pairPenalty(cards[cardIndex], slots[slotIndex])
            });
        }
    }
    pairs.sort(comparePairs);
    const usedCards = new Set();
    const matchedSlots = new Set();
    for (const pair of pairs) {
        if (usedCards.has(pair.cardIndex) || matchedSlots.has(pair.slotIndex))
            continue;
        usedCards.add(pair.cardIndex);
        matchedSlots.add(pair.slotIndex);
    }
    return new Set([...matchedSlots].map(index => slots[index]));
}

export function matchMagicSkeletonSlots(cards, slots) {
    if (!slots?.length) return [];
    if (!cards?.length) return [...slots];
    const cardsByBucket = Object.groupBy(cards, cardBucketKey);
    const slotsByBucket = Object.groupBy(slots, cardBucketKey);
    const matched = new Set();
    for (const [bucket, bucketSlots] of Object.entries(slotsByBucket)) {
        const bucketCards = cardsByBucket[bucket];
        if (!bucketCards?.length) continue;
        for (const slot of matchBucket(bucketCards, bucketSlots))
            matched.add(slot);
    }
    return slots.filter(slot => !matched.has(slot));
}
