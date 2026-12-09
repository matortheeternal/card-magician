import FlagRule from './FlagRule.js';

const L = localize('game-magic-statistics');

export default class PowerThresholdRule extends FlagRule {
    static threshold = 0;

    get label() { return L`Power ${this.constructor.threshold} or more`; }

    get applies() {
        return (this.creature.power ?? 0) >= this.constructor.threshold;
    }
}

export class FourPowerRule extends PowerThresholdRule {
    static threshold = 4;
}

export class FivePowerRule extends PowerThresholdRule {
    static threshold = 5;
}
