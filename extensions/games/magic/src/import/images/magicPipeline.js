// Magic-specific card assembly pipeline (matches pipeline/read.py).
import { facts, cardFacts } from './rules.js';
import { artBoxes } from './art.js';
import { assemble } from './assemble.js';

const NOT_A_CARD = 'not a card: no name or type line found';
const ROTATED_LAYOUTS = new Set(['split', 'aftermath', 'room']);
const FIELDS = [
    'name', 'manaCost', 'typeLine', 'rulesText', 'preText', 'postText',
    'flavorText', 'power', 'toughness', 'loyalty', 'colorIndicator',
    'rarity', 'watermark'
];

function pyRound(value) {
    const floor = Math.floor(value);
    const diff = value - floor;
    if (diff < 0.5) return floor;
    if (diff > 0.5) return floor + 1;
    return floor % 2 === 0 ? floor : floor + 1;
}

export function classifyMagicCard({ scale, found, seen }) {
    const card = cardFacts(facts(found), seen);
    const boxes = artBoxes(card, found, Boolean(seen.clear));
    const art = boxes.map(([slot, box]) => ({
        slot,
        box: box.map(value => pyRound(value / scale))
    }));

    if (ROTATED_LAYOUTS.has(card.layout))
        return { card, art, skipText: true, maskKey: null, error: null };

    const hasNameOrType = found.some(
        line => line.region === 'name' || line.region === 'type'
    );
    if (!hasNameOrType)
        return { card, art, skipText: true, maskKey: null, error: NOT_A_CARD };

    return {
        card,
        art,
        skipText: false,
        maskKey: card.sourceTemplate,
        error: null
    };
}

export function assembleMagicRecord({ image, card, art, readLines, error }) {
    if (error) return { image, error };

    const base = {
        image,
        renderer: card.renderer,
        layout: card.layout,
        template: card.template,
        faceSymbol: card.faceSymbol,
        art
    };

    if (ROTATED_LAYOUTS.has(card.layout)) {
        const fields = Object.fromEntries(FIELDS.map(f => [f, null]));
        return { ...base, fields, unread: 'rotated text' };
    }

    const assembled = assemble(readLines, card.sourceTemplate);
    const merged = {
        ...assembled.fields,
        colorIndicator: card.colorIndicator,
        rarity: card.rarity,
        watermark: card.watermark
    };
    const fields = Object.fromEntries(FIELDS.map(f => [f, merged[f] ?? null]));
    const result = { ...base, fields };
    if (assembled.parts) result.parts = assembled.parts;
    return result;
}

/**
 * Runs the full two-stage Magic reading pipeline on one image using any
 * game-agnostic CardReaderEngine (or IPC client exposing detectCard + readCardLines).
 */
export async function readMagicCard(engine, imagePath) {
    const detected = await engine.detectCard(imagePath);
    if (detected.error) return { image: imagePath, error: detected.error };

    const { card, art, skipText, maskKey, error } = classifyMagicCard(detected);
    if (error || skipText) {
        return assembleMagicRecord({
            image: imagePath, card, art, readLines: [], error
        });
    }

    const readLines = await engine.readCardLines(
        imagePath, detected.scale, detected.found, maskKey
    );
    return assembleMagicRecord({
        image: imagePath, card, art, readLines, error: null
    });
}
