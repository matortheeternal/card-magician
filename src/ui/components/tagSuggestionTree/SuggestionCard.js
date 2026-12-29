const L = localize('tag-suggestion-tree');

function decisionFor(decisions, card) {
    if (!decisions.has(card)) decisions.set(card, { accepted: [], declined: [] });
    return decisions.get(card);
}

export default class SuggestionCard {
    checked = true;

    constructor(group, card) {
        this.group = group;
        this.card = card;
    }

    get label() {
        return this.card.name || L`Untitled card`;
    }

    get checkedState() {
        return String(this.checked);
    }

    setChecked(checked) {
        if (checked === this.checked) return;
        this.checked = checked;
        this.group.checkedCount += checked ? 1 : -1;
    }

    toggle() {
        this.setChecked(!this.checked);
    }

    recordDecision(decisions) {
        const decision = decisionFor(decisions, this.card);
        const list = this.checked ? decision.accepted : decision.declined;
        list.push(this.group.tag);
    }
}
