import PointRule from './PointRule.js';

export default class FlagRule extends PointRule {
    get applies() {
        return false;
    }

    get points() {
        return this.applies ? 1 : 0;
    }
}
