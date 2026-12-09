import FlagRule from './FlagRule.js';

const L = localize('game-magic-statistics');

export default class LibrarySearchRule extends FlagRule {
    get label() { return L`Library search`; }

    get applies() {
        return this.creature.nodes({ kind: 'SearchLibraryEffect' }).length > 0;
    }
}
