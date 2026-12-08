import './magicAsFanStatistics.css';

const L = localize('game-magic-statistics');

function describePool({ slot, entry }) {
    const label = slot.label || L`Unnamed slot`;
    return L`${label} (${entry.expression})`;
}

class MagicAsFanStatistics extends HTMLElement {
    connectedCallback() {
        this.innerHTML = (
            `<cm-pack-scale></cm-pack-scale>
            <div class="stats-grid">
                <cm-chart report="removal-share"></cm-chart>
                <cm-chart report="fixing-share"></cm-chart>
                <cm-chart report="removal-as-fan"></cm-chart>
                <cm-chart report="creature-as-fan"></cm-chart>
                <cm-chart class="stats-curve" report="fixing-demand"></cm-chart>
                <cm-chart class="stats-curve" report="tag-as-fan"></cm-chart>
                <cm-chart class="stats-curve" report="tag-color"></cm-chart>
                <cm-chart class="stats-curve" report="mechanic-as-fan"></cm-chart>
                <cm-chart report="card-pack-odds"></cm-chart>
                <cm-chart report="unpacked-cards"></cm-chart>
            </div>`
        );
    }

    describeScope({ project, emptyPools } = {}) {
        if (!project?.pack?.length)
            return L`This project has no pack slots. Add them in Settings under Packs.`;
        const policy = L([
            'Pack statistics use this project\'s pack slots. '
            + 'Tokens and emblems are excluded.'
        ]);
        if (!emptyPools.length) return policy;
        const pools = emptyPools.map(describePool).join(', ');
        return `${policy} ${L`Pools that match no cards: ${pools}.`}`;
    }
}

customElements.define('cm-magic-as-fan-statistics', MagicAsFanStatistics);
