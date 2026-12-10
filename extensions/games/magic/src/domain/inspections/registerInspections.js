import CardInspector from './CardInspector.js';
import pieInspections from './pieInspections.js';
import { CARD_INSPECTIONS } from './cardInspections.js';

export function registerInspections(game) {
    game.cardInspector = new CardInspector();
    for (const inspection of [...pieInspections(), ...CARD_INSPECTIONS])
        game.registerInspection(inspection);
}
