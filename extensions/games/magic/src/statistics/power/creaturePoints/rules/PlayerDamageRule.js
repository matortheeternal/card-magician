import TagRule from './TagRule.js';

const L = localize('game-magic-statistics');

export default class PlayerDamageRule extends TagRule {
    static tags = ['burn-player', 'opponent-loses-life'];

    get label() { return L`Damages players`; }
}
