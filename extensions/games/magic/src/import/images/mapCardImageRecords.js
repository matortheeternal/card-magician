import { mapCardImageFace } from './cardImageFace.js';
import { cardImageArt } from './cardImageArt.js';

const BACK_FOR_FRONT = {
    day: 'night', modal_front: 'modal_back', battle: 'back_triangle'
};
const PATH_SPLIT = /[\\/]/;

const defaultOptions = {
    parseManaCost: cost => ({ __type: 'ManaCost', symbols: cost }),
    normalizeColors: () => {}
};

export function baseNameOf(filePath) {
    return String(filePath ?? '').split(PATH_SPLIT).pop();
}

function isFrontAndBack(front, back) {
    return BACK_FOR_FRONT[front.faceSymbol] === back.faceSymbol;
}

function doubleFacedPair(first, second) {
    if (!first || !second || first.error || second.error) return null;
    if (isFrontAndBack(first, second)) return { front: first, back: second };
    if (isFrontAndBack(second, first)) return { front: second, back: first };
    return null;
}

export function pairFaces(records) {
    const cards = [];
    for (let index = 0; index < records.length; index++) {
        const pair = doubleFacedPair(records[index], records[index + 1]);
        if (pair) index++;
        cards.push(pair ?? { front: records[index] });
    }
    return cards;
}

function attentionReason(record) {
    if (!String(record.fields?.name ?? '').trim()) return 'no name read';
    if (record.rarityUncertain) return 'rarity guessed from the set symbol';
    return null;
}

class CardImageImport {
    cards = [];
    pairs = [];
    skipped = [];
    needsAttention = [];
    renderers = {};

    constructor(options) {
        this.options = options;
    }

    get summary() {
        const { cards, pairs, skipped, needsAttention, renderers } = this;
        return {
            importedCount: cards.length,
            pairCount: pairs.length,
            pairs, renderers, needsAttention, skipped
        };
    }

    add({ front, back }) {
        if (front.error) return this.skip(front);
        const faces = back ? [front, back] : [front];
        faces.forEach(record => this.inspect(record));
        const card = { front: this.mapFace(front), notes: this.notes(faces) };
        if (back) card.back = this.mapFace(back);
        if (back) this.addPair(card, front, back);
        const images = cardImageArt(front, back);
        if (images) card.images = images;
        this.cards.push(card);
    }

    skip(record) {
        const fileName = baseNameOf(record.image);
        const entry = { fileName, reason: String(record.error) };
        this.skipped.push(entry);
        this.needsAttention.push(entry);
    }

    inspect(record) {
        const { renderer } = record;
        if (renderer) this.renderers[renderer] = (this.renderers[renderer] ?? 0) + 1;
        const reason = attentionReason(record);
        if (!reason) return;
        this.needsAttention.push({ fileName: baseNameOf(record.image), reason });
    }

    mapFace(record) {
        return mapCardImageFace(record, this.options);
    }

    notes(faces) {
        const [front, back] = faces.map(record => baseNameOf(record.image));
        if (!back) return `Imported from: ${front}`;
        return `Imported from:\nFront: ${front}\nBack: ${back}`;
    }

    addPair(card, front, back) {
        this.pairs.push({
            frontFile: baseNameOf(front.image),
            backFile: baseNameOf(back.image),
            frontName: card.front.name ?? '',
            backName: card.back.name ?? ''
        });
    }
}

export function mapCardImageRecords(records, options = {}) {
    const result = new CardImageImport({ ...defaultOptions, ...options });
    for (const card of pairFaces(records)) result.add(card);
    return { cards: result.cards, summary: result.summary };
}
