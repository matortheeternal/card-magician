import activeTextStructure from './activeTextStructure.js';

export default function hasSpecialLayout(card) {
    return activeTextStructure(card) !== 'none';
}
