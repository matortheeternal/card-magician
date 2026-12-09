import { effectiveTags } from 'oracle-of-pie';
import { removalRecord } from '../asFan/removal.js';
import PowerCurve from '../power/PowerCurve.js';
import WinRateCurve from './WinRateCurve.js';

const L = localize('game-magic-statistics');
const CANON_COLOR = '#aab4c0';

function suggestedRemoval(record) {
    return removalRecord(new Set(effectiveTags(record.suggestedTags)));
}

export default class SetComparison {
    constructor(canonSet, game) {
        this.canonSet = canonSet;
        this.registry = game.statistics;
        this.sets = [
            { id: 'project', label: L`Your set` },
            { id: 'canon', label: canonSet.name, color: CANON_COLOR }
        ];
        const filter = (cards, expression) => game.filter(cards, expression);
        this.canonPrepared = this.registry.preparePackRecords(canonSet, filter);
    }

    get yourSet() { return this.sets[0]; }
    get canonSetCategory() { return this.sets[1]; }

    get includedCanonRecords() {
        this.cachedIncludedCanon ??= this.canonPrepared.entries
            .map(entry => entry.record)
            .filter(record => this.registry.include(record));
        return this.cachedIncludedCanon;
    }

    get canonPowerCurve() {
        this.cachedPowerCurve ??= new PowerCurve(this.includedCanonRecords);
        return this.cachedPowerCurve;
    }

    get canonWinRateCurve() {
        this.cachedWinRateCurve ??= new WinRateCurve(this.includedCanonRecords);
        return this.cachedWinRateCurve;
    }

    canonRecords(packs) {
        if (this.canonScale?.packs === packs) return this.canonScale.records;
        const { records } = this.registry.scalePackRecords(this.canonPrepared, packs);
        this.canonScale = { packs, records };
        return records;
    }

    compareRecord(record, set) {
        const annotated = this.canonWinRateCurve.annotate(
            this.canonPowerCurve.annotate(record)
        );
        return {
            ...annotated, ...suggestedRemoval(record),
            comparisonSet: set.id, comparisonSets: this.sets
        };
    }

    context(projectContext) {
        const yours = projectContext.records
            .map(record => this.compareRecord(record, this.yourSet));
        const canon = this.canonRecords(projectContext.packs)
            .map(record => this.compareRecord(record, this.canonSetCategory));
        return { ...projectContext, records: [...yours, ...canon], emptyPools: [] };
    }
}
