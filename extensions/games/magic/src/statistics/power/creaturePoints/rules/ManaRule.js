import PointRule from './PointRule.js';

const L = localize('game-magic-statistics');

function manaAmount([effect]) {
    return Number.isFinite(effect.amount) ? Math.max(1, effect.amount) : 1;
}

export default class ManaRule extends PointRule {
    get label() { return L`Mana produced`; }

    get points() {
        const effects = this.creature.nodes({ kind: 'AddManaEffect' });
        return effects.reduce((sum, entry) => sum + manaAmount(entry), 0);
    }
}
