import SuggestionCard from './SuggestionCard.js';

export default class SuggestionGroup {
    constructor({ tag, cards }) {
        this.tag = tag;
        this.entries = cards.map(card => new SuggestionCard(this, card));
        this.checkedCount = this.entries.length;
    }

    get label() {
        return this.tag;
    }

    get checkedState() {
        if (!this.checkedCount) return 'false';
        if (this.checkedCount === this.entries.length) return 'true';
        return 'mixed';
    }

    toggle() {
        const checked = this.checkedState !== 'true';
        for (const entry of this.entries) entry.setChecked(checked);
    }
}
