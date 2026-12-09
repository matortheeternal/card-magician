import CardPower from './CardPower.js';

export function powerRecord(card, game, project) {
    return { power: new CardPower(card, game, project) };
}
