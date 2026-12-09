import FlagRule from './FlagRule.js';

const L = localize('game-magic-statistics');

export default class ModalRule extends FlagRule {
    get label() { return L`Modal`; }

    get applies() {
        return this.creature.abilities.some(ability => ability.isModal);
    }
}
