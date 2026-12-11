function decisionFor(decisions, card) {
    if (!decisions.has(card)) decisions.set(card, { accepted: [], declined: [] });
    return decisions.get(card);
}

function allIndices(length) {
    return new Set(Array.from({ length }, (_, index) => index));
}

export default class TagSuggestionState {
    #groups = [];
    #expanded = new Set();
    #selected = [];

    get groups() {
        return this.#groups;
    }

    reset(groups) {
        this.#groups = groups;
        this.#expanded.clear();
        this.#selected = groups.map(({ cards }) => allIndices(cards.length));
    }

    isExpanded(groupIndex) {
        return this.#expanded.has(groupIndex);
    }

    toggleExpanded(groupIndex) {
        if (this.#expanded.has(groupIndex)) {
            this.#expanded.delete(groupIndex);
            return;
        }
        this.#expanded.add(groupIndex);
    }

    isCardSelected(groupIndex, cardIndex) {
        return Boolean(this.#selected[groupIndex]?.has(cardIndex));
    }

    groupSelectionState(groupIndex) {
        const selected = this.#selected[groupIndex]?.size ?? 0;
        const total = this.#groups[groupIndex]?.cards.length ?? 0;
        if (!selected) return 'none';
        if (selected === total) return 'all';
        return 'partial';
    }

    toggleGroup(groupIndex) {
        const group = this.#groups[groupIndex];
        if (!group) return false;
        const selectAll = this.groupSelectionState(groupIndex) !== 'all';
        this.#selected[groupIndex] = selectAll
            ? allIndices(group.cards.length) : new Set();
        return true;
    }

    toggleCard(groupIndex, cardIndex) {
        const selected = this.#selected[groupIndex];
        if (!selected) return false;
        if (selected.has(cardIndex)) {
            selected.delete(cardIndex);
            return true;
        }
        selected.add(cardIndex);
        return true;
    }

    visibleRows() {
        const rows = [];
        const groupCount = this.#groups.length;
        for (let groupIndex = 0; groupIndex < groupCount; groupIndex++) {
            const { tag, cards } = this.#groups[groupIndex];
            rows.push({
                id: `suggestion-group-${groupIndex}`,
                kind: 'group',
                groupIndex,
                tag,
                count: cards.length,
                depth: 0,
                position: groupIndex + 1,
                siblings: groupCount
            });
            if (!this.isExpanded(groupIndex)) continue;
            for (let cardIndex = 0; cardIndex < cards.length; cardIndex++) {
                rows.push({
                    id: `suggestion-card-${groupIndex}-${cardIndex}`,
                    kind: 'card',
                    groupIndex,
                    cardIndex,
                    card: cards[cardIndex],
                    depth: 1,
                    position: cardIndex + 1,
                    siblings: cards.length
                });
            }
        }
        return rows;
    }

    decisions() {
        const decisions = new Map();
        for (let groupIndex = 0; groupIndex < this.#groups.length; groupIndex++) {
            const { tag, cards } = this.#groups[groupIndex];
            const selected = this.#selected[groupIndex];
            for (let cardIndex = 0; cardIndex < cards.length; cardIndex++) {
                const decision = decisionFor(decisions, cards[cardIndex]);
                const list = selected.has(cardIndex)
                    ? decision.accepted : decision.declined;
                list.push(tag);
            }
        }
        return decisions;
    }
}
