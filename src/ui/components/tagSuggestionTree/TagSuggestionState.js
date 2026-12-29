import SuggestionGroup from './SuggestionGroup.js';

export default class TagSuggestionState {
    #groups = [];
    #items = [];

    get groups() {
        return this.#groups;
    }

    get items() {
        return this.#items;
    }

    reset(groups) {
        this.#groups = groups;
        this.#items = groups.map(group => new SuggestionGroup(group));
    }

    decisions() {
        const decisions = new Map();
        const entries = this.#items.flatMap(group => group.entries);
        for (const entry of entries) entry.recordDecision(decisions);
        return decisions;
    }
}
