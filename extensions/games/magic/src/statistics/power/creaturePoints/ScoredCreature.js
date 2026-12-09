import { Query } from 'oracle-of-pie';

export default class ScoredCreature {
    constructor(parsed) {
        this.parsed = parsed;
    }

    get power() {
        return this.parsed.card.printed.powerValue;
    }

    get toughness() {
        return this.parsed.card.printed.toughnessValue;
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

    hasTag(tags) {
        return tags.some(tag => this.tags.has(tag));
    }

    nodes(spec) {
        const query = Query.compile(spec);
        return this.parsed.walked.filter(([node, context]) => query.test(node, context));
    }
}
