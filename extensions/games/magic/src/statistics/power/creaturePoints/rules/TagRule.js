import FlagRule from './FlagRule.js';

export default class TagRule extends FlagRule {
    static tags = [];

    get applies() {
        return this.creature.hasTag(this.constructor.tags);
    }
}
