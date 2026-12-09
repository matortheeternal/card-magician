import './magicAsFanStatistics.css';

const L = localize('game-magic-statistics');

function describePool({ slot, entry }) {
    const label = slot.label || L`Unnamed slot`;
    return L`${label} (${entry.expression})`;
}

function emptyPoolsNotice(emptyPools) {
    if (!emptyPools.length) return '';
    return L`Pools that match no cards: ${emptyPools.map(describePool).join(', ')}.`;
}

function unpackedNotice({ records, registry }) {
    const count = records.filter(record => (
        record.packRate === 0 && registry.include(record)
    )).length;
    if (!count) return '';
    if (count === 1) return L`1 card is in no pack slot.`;
    return L`${count} cards are in no pack slot.`;
}

class MagicAsFanStatistics extends HTMLElement {
    connectedCallback() {
        this.innerHTML = (
            `<cm-pack-scale></cm-pack-scale>
            <div class="stats-grid">
                <cm-chart report="removal-rate"></cm-chart>
                <cm-chart report="fixing-rate"></cm-chart>
                <cm-chart report="creature-rate"></cm-chart>
                <cm-chart report="legendary-rate"></cm-chart>
                <cm-chart class="stats-curve" report="pack-chance"></cm-chart>
                <cm-chart class="stats-curve" report="removal-methods"></cm-chart>
                <cm-chart report="creature-as-fan"></cm-chart>
                <cm-chart report="card-type-as-fan"></cm-chart>
                <cm-chart report="creature-type-as-fan"></cm-chart>
                <cm-chart report="subtype-as-fan"></cm-chart>
                <cm-chart report="fixing-demand"></cm-chart>
                <cm-chart report="card-frequency"></cm-chart>
                <cm-chart class="stats-curve" report="tag-as-fan"></cm-chart>
                <cm-chart class="stats-curve" report="tag-color"></cm-chart>
                <cm-chart class="stats-curve" report="mechanic-as-fan"></cm-chart>
            </div>`
        );
    }

    describeScope(context) {
        if (!context?.project?.pack?.length)
            return L`This project has no pack slots. Add them in Settings under Packs.`;
        const policy = L([
            'Pack statistics use this project\'s pack slots. '
            + 'Tokens and emblems are excluded.'
        ]);
        const notices = [emptyPoolsNotice(context.emptyPools), unpackedNotice(context)];
        return [policy, ...notices].filter(Boolean).join(' ');
    }
}

customElements.define('cm-magic-as-fan-statistics', MagicAsFanStatistics);
