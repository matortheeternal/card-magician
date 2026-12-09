import TagRule from './TagRule.js';

const L = localize('game-magic-statistics');

export default class TempoRule extends TagRule {
    static tags = ['removal-bounce', 'tapper-creature', 'freeze-creature'];

    get label() { return L`Tempo`; }
}
