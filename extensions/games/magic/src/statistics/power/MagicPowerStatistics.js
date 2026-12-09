import PowerCurve from './PowerCurve.js';

const L = localize('game-magic-statistics');

function curveContext(context) {
    const included = context.records.filter(record => context.registry.include(record));
    const curve = new PowerCurve(included);
    return { ...context, records: context.records.map(record => curve.annotate(record)) };
}

class MagicPowerStatistics extends HTMLElement {
    get charts() { return this.querySelectorAll('cm-chart'); }

    connectedCallback() {
        this.innerHTML = (
            `<div class="stats-grid">
                <cm-chart class="stats-curve" report="power-curve"></cm-chart>
                <cm-chart report="power-outliers"></cm-chart>
                <cm-chart report="strongest-cards"></cm-chart>
                <cm-chart class="stats-curve" report="win-rate-rarity"></cm-chart>
                <cm-chart report="color-balance"></cm-chart>
                <cm-chart report="canon-fit"></cm-chart>
                <cm-chart report="archetype-speed"></cm-chart>
                <cm-chart report="rules-recognition"></cm-chart>
            </div>`
        );
    }

    describeScope() {
        return L([
            'Creature points follow Distraction Makers\' method. Win rate and deck speed '
            + 'are oracle-of-pie estimates fitted to 17lands Premier Draft data; treat '
            + 'them as rough guides to individual cards.'
        ]);
    }

    updateContext(context) {
        if (!context) return;
        const powerContext = curveContext(context);
        for (const chart of this.charts) chart.context = powerContext;
    }
}

customElements.define('cm-magic-power-statistics', MagicPowerStatistics);
