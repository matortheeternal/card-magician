import { Query } from 'oracle-of-pie';
import EnteringCounters from './EnteringCounters.js';
import { restrictingCounterKinds } from './restrictingCounters.js';
import { entryAbilities } from './entryAbilities.js';
import { isSelfEntry } from './selfEntry.js';

function crewValue(keyword) {
    if (keyword.name !== 'crew') return null;
    const entry = keyword.typedParameters?.find(item => item.key === 'number');
    const value = entry?.parameter?.value;
    return Number.isFinite(value) ? value : null;
}

function abilityCrewCosts(ability) {
    if (!ability.isKeywordAbility) return [];
    const keywords = ability.keywords?.keywords ?? [];
    return keywords.map(crewValue).filter(value => value !== null);
}

function minimumCrewCost(abilities) {
    const costs = abilities.flatMap(abilityCrewCosts);
    return costs.length ? Math.min(...costs) : null;
}

export default class ScoredCreature {
    constructor(parsed) {
        this.parsed = parsed;
    }

    static isScorable(parsed) {
        const { powerValue, toughnessValue } = parsed.card.printed;
        return powerValue !== null && toughnessValue !== null;
    }

    get counters() {
        this.cachedCounters ??= new EnteringCounters(
            this.nodes({ kind: 'EntersWithCountersEffect' }),
            restrictingCounterKinds(this.parsed.walked)
        );
        return this.cachedCounters;
    }

    get counterGrowth() {
        return this.counters.plusOne - this.counters.minusOne;
    }

    get power() {
        return this.parsed.card.printed.powerValue + this.counterGrowth;
    }

    get toughness() {
        return this.parsed.card.printed.toughnessValue + this.counterGrowth;
    }

    get entersTapped() {
        const entries = this.nodes({ kind: 'EntersTappedEffect' });
        return entries.some(([node]) => isSelfEntry(node));
    }

    get isCreature() {
        return this.parsed.card.isCreature;
    }

    get crewCost() {
        if (this.cachedCrewCost === undefined)
            this.cachedCrewCost = minimumCrewCost(this.abilities);
        return this.cachedCrewCost;
    }

    get abilities() {
        return this.parsed.text.abilities;
    }

    get tags() {
        this.cachedTags ??= new Set(this.parsed.tags.keys());
        return this.cachedTags;
    }

    get features() {
        return this.parsed.estimateFeatures;
    }

    isEntryAbility(ability) {
        this.cachedEntryAbilities ??= entryAbilities(this.parsed.walked);
        return this.cachedEntryAbilities.has(ability);
    }

    hasTag(tags) {
        return tags.some(tag => this.tags.has(tag));
    }

    nodes(spec) {
        const query = Query.compile(spec);
        return this.parsed.walked.filter(([node, context]) => query.test(node, context));
    }
}
