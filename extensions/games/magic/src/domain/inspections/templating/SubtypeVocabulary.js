import { getCardModels } from '../../cardModels.js';

const SUBTYPE_SEPARATOR = /\s+/;
const COMMONLY_REFERENCED = [
    'Forest', 'Island', 'Swamp', 'Mountain', 'Plains', 'Equipment', 'Aura',
    'Vehicle', 'Mount', 'Saga', 'Class', 'Food', 'Treasure', 'Clue'
];
const ENGLISH_WORDS = new Set([
    'time', 'wall', 'plant', 'scout', 'construct', 'shade', 'rogue', 'noble',
    'citizen', 'spirit', 'elder', 'performer', 'child', 'lord', 'god'
]);
const PLURAL_ENDINGS = [
    ['ves', 'f'], ['ves', 'fe'], ['men', 'man'], ['es', ''], ['s', '']
];

function singularForms(word) {
    const forms = [word];
    for (const [plural, singular] of PLURAL_ENDINGS)
        if (word.endsWith(plural)) forms.push(word.slice(0, -plural.length) + singular);
    return forms;
}

function faceSubtypes(face) {
    return (face.subType ?? '').split(SUBTYPE_SEPARATOR).filter(Boolean);
}

export default class SubtypeVocabulary {
    static fromCards(cards) {
        const subtypes = [...COMMONLY_REFERENCED];
        for (const card of cards)
            subtypes.push(...getCardModels(card).flatMap(faceSubtypes));
        return new SubtypeVocabulary(subtypes);
    }

    constructor(subtypes) {
        this.words = new Set();
        for (const subtype of subtypes) {
            const word = subtype.toLowerCase();
            if (word.length > 2 && !ENGLISH_WORDS.has(word)) this.words.add(word);
        }
    }

    isSubtype(word) {
        return singularForms(word).some(form => this.words.has(form));
    }
}
