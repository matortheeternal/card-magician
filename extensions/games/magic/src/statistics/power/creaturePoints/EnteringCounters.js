import { isSelfEntry } from './selfEntry.js';

const PLUS_ONE = '+1/+1';
const MINUS_ONE = '-1/-1';
const ALWAYS_DISABLING = ['stun', 'slumber'];
const KEYWORD_COUNTERS = new Set([
    'deathtouch', 'decayed', 'double strike', 'exalted', 'first strike', 'flying',
    'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'shadow',
    'trample', 'vigilance'
]);


function counterGroup([node]) {
    return { kinds: node.kinds ?? [], count: node.counterCount ?? 1 };
}

function countWhere(groups, test) {
    return groups.filter(test).reduce((sum, group) => sum + group.count, 0);
}

export default class EnteringCounters {
    constructor(entries, restrictingKinds) {
        this.groups = entries.filter(([node]) => isSelfEntry(node)).map(counterGroup);
        this.disablingKinds = new Set([...ALWAYS_DISABLING, ...restrictingKinds]);
    }

    get plusOne() {
        return countWhere(this.groups, ({ kinds }) => kinds.includes(PLUS_ONE));
    }

    get minusOne() {
        return countWhere(this.groups, ({ kinds }) => kinds.length === 1
            && kinds[0] === MINUS_ONE);
    }

    get keywords() {
        return countWhere(this.groups, ({ kinds }) => !kinds.includes(PLUS_ONE)
            && kinds.length > 0 && kinds.every(kind => KEYWORD_COUNTERS.has(kind)));
    }

    get disabling() {
        return countWhere(this.groups, ({ kinds }) =>
            kinds.some(kind => this.disablingKinds.has(kind)));
    }
}
