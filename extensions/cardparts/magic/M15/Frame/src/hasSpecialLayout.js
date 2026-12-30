import activeTextStructure from './activeTextStructure.js';

const SPECIAL_LAYOUT_STRUCTURES = new Set(['mutate', 'statBox', 'leveler', 'station']);

export default function hasSpecialLayout(card) {
    return SPECIAL_LAYOUT_STRUCTURES.has(activeTextStructure(card));
}
