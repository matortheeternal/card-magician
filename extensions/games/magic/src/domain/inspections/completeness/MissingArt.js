import CardInspection from '../CardInspection.js';
import { COMPLETENESS } from '../categories.js';
import { hasArt } from '../faceTraits.js';
import { getCardFaces, getSubcardModels } from '../../cardModels.js';

const L = localize('game-magic');

export default class MissingArt extends CardInspection {
    constructor() {
        super({
            id: 'missing-art',
            title: L`Cards without art`,
            category: COMPLETENESS,
            description: L`Cards with no art image yet.`,
            enabledByDefault: false
        });
    }

    findingFor(face, card) {
        const ownsArtField = Object.hasOwn(face, 'artImage');
        if (!ownsArtField && !getCardFaces(card).includes(face)) return null;
        if (!ownsArtField && getSubcardModels(face).some(part => {
            return Object.hasOwn(part, 'artImage');
        })) return null;
        return hasArt(face) ? null : L`Card has no art.`;
    }
}
