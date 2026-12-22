import { getBuiltInCreditRules } from './creditRules.js';
import { compileCreditPattern, createPatternRule } from './creditPatterns.js';

export default class CreditRuleSet {
    #order = [];
    #disabled = new Set();

    constructor({ rules = [], patterns = [], artists = [] } = {}) {
        this.patterns = [...new Set(patterns)];
        this.artists = [...new Set(artists)];
        const available = this.#available();
        const stored = rules.filter(entry => available.has(entry.id));
        const storedIds = new Set(stored.map(entry => entry.id));
        const added = [...available.keys()].filter(id => !storedIds.has(id));
        this.#order = [...storedIds, ...added];
        this.#disabled = new Set(stored.filter(entry => !entry.enabled)
            .map(entry => entry.id));
    }

    #available() {
        const patterns = this.patterns.map(createPatternRule);
        const rules = [...getBuiltInCreditRules(), ...patterns];
        return new Map(rules.map(rule => [rule.id, rule]));
    }

    get entries() {
        const available = this.#available();
        return this.#order.map(id => ({
            rule: available.get(id), enabled: !this.#disabled.has(id)
        }));
    }

    get enabledRules() {
        return this.entries.filter(entry => entry.enabled).map(entry => entry.rule);
    }

    setEnabled(id, enabled) {
        if (enabled) this.#disabled.delete(id);
        if (!enabled) this.#disabled.add(id);
    }

    move(id, offset) {
        const from = this.#order.indexOf(id);
        const to = from + offset;
        if (from < 0 || to < 0 || to >= this.#order.length) return;
        [this.#order[from], this.#order[to]] = [this.#order[to], this.#order[from]];
    }

    addPattern(text) {
        const pattern = text.trim();
        if (this.patterns.includes(pattern)) return false;
        if (!compileCreditPattern(pattern)) return false;
        this.patterns.push(pattern);
        this.#order.unshift(createPatternRule(pattern).id);
        return true;
    }

    addArtist(text) {
        const name = text.trim();
        if (!name || this.artists.includes(name)) return;
        this.artists.push(name);
    }

    removePattern(id) {
        const rule = this.#available().get(id);
        if (!rule?.isPattern) return;
        this.patterns = this.patterns.filter(pattern => pattern !== rule.pattern);
        this.#order = this.#order.filter(entry => entry !== id);
        this.#disabled.delete(id);
    }

    save() {
        return {
            rules: this.entries.map(({ rule, enabled }) => ({ id: rule.id, enabled })),
            patterns: this.patterns,
            artists: this.artists
        };
    }
}
