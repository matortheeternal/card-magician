import BorderCondition from './BorderCondition.js';

const L = localize('game-magic');
const WORDS = /\s+/;

function typeWords(face) {
    const typeLine = `${face.superType ?? ''} ${face.subType ?? ''}`.toLowerCase();
    return new Set(typeLine.split(WORDS).filter(Boolean));
}

export default class TypeCondition extends BorderCondition {
    static kind = 'type';
    static label = L`Has type`;

    matches(face) {
        const words = typeWords(face);
        const wanted = this.value.split(WORDS).filter(Boolean);
        return wanted.length > 0 && wanted.every(word => words.has(word));
    }
}
