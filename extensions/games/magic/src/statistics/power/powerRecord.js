import CardPower from './CardPower.js';

export function powerRecord(card, game, project) {
    return { cardPower: new CardPower(card, game, project) };
}
