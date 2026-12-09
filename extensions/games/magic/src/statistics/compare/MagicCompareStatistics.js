import './CanonSetPicker.js';
import './magicCompareStatistics.css';
import CanonSet from '../../domain/canonSets/CanonSet.js';
import { loadCanonSetCards } from '../../domain/canonSets/canonSetSource.js';
import SetComparison from './SetComparison.js';

const L = localize('game-magic-statistics');
const CANON_SET_KEY = 'compareCanonSet';
const CHECK_CONNECTION = () => L`Check your internet connection and try again.`;

class MagicCompareStatistics extends window.ReactiveComponent {
    get picker() { return this.querySelector('cm-canon-set-picker'); }
    get message() { return this.querySelector('.stats-empty'); }
    get messageText() { return this.message.querySelector('p'); }
    get retryButton() { return this.message.querySelector('sl-button'); }
    get grid() { return this.querySelector('.stats-grid'); }
    get charts() { return this.querySelectorAll('cm-chart'); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = (
            `<header>
                <cm-canon-set-picker></cm-canon-set-picker>
                <cm-pack-scale></cm-pack-scale>
            </header>
            <div class="stats-empty">
                <p></p>
                <sl-button size="small" data-click-action="retry" hidden>
                    ${L`Try again`}
                </sl-button>
            </div>
            <div class="stats-grid" hidden>
                <cm-chart report="compare-colors"></cm-chart>
                <cm-chart report="compare-pack-chance"></cm-chart>
                <cm-chart class="stats-curve" report="compare-curve"></cm-chart>
                <cm-chart class="stats-curve" report="compare-removal"></cm-chart>
                <cm-chart report="compare-creature-types"></cm-chart>
                <cm-chart report="compare-card-types"></cm-chart>
                <cm-chart class="stats-curve" report="compare-rules-text"></cm-chart>
                <cm-chart class="stats-curve" report="compare-power-curve"></cm-chart>
                <cm-chart report="compare-win-rate"></cm-chart>
                <cm-chart report="compare-archetype-speed"></cm-chart>
                <cm-chart class="stats-curve"
                          report="compare-creature-outliers"></cm-chart>
                <cm-chart class="stats-curve"
                          report="compare-win-rate-outliers"></cm-chart>
            </div>`
        );
    }

    bind() {
        this.on('canon-set-change', event => this.chooseSet(event.detail.code));
        this.handleEvents('click', { retry: () => this.start() });
    }

    describeScope() {
        return L([
            'The canon set uses a standard pack of 10 commons, 3 uncommons, 1 rare or '
            + 'mythic, and 1 land, without basic lands. Your set uses its own pack '
            + 'slots. Removal comes from tag suggestions on both sets. Win rate and '
            + 'deck speed are oracle-of-pie estimates that ignore unrecognized rules '
            + 'text.'
        ]);
    }

    updateContext(context) {
        this.context = context;
        this.starting ??= this.start();
        this.updateCharts();
    }

    openCard(card) {
        if (!this.comparison?.canonSet.cards.includes(card) || !card.scryfallUrl) return;
        Promise.resolve(activeGame.platform.openUrl(card.scryfallUrl)).catch(error => {
            log('canon-sets').warn('Could not open Scryfall card', error);
        });
    }

    async start() {
        this.showMessage(L`Loading canon sets from Scryfall…`);
        try {
            await this.picker.load();
        } catch (error) {
            log('canon-sets').warn('Could not list canon sets', error);
            this.showMessage(`${L`Scryfall could not be reached.`} ${CHECK_CONNECTION()}`,
                             true);
            return;
        }
        await this.chooseSet(this.selectedCode ?? activeGame.config.get(CANON_SET_KEY));
    }

    async chooseSet(code) {
        if (!code) {
            this.showMessage(L`Choose a canon set to compare your set with.`);
            return;
        }
        this.picker.value = code;
        if (code === this.comparison?.canonSet.code) {
            this.updateCharts();
            return;
        }
        this.selectedCode = code;
        this.comparison = null;
        await activeGame.config.set(CANON_SET_KEY, code);
        await this.loadComparison(code, this.picker.setName(code) ?? code.toUpperCase());
    }

    async loadComparison(code, name) {
        this.showMessage(L`Loading ${name} from Scryfall…`);
        try {
            const cards = await loadCanonSetCards(code);
            if (code !== this.selectedCode) return;
            const canonSet = new CanonSet({ code, name }, cards, activeGame);
            this.comparison = new SetComparison(canonSet, activeGame);
        } catch (error) {
            log('canon-sets').warn(`Could not load canon set ${code}`, error);
            this.showMessage(
                `${L`${name} could not be loaded from Scryfall.`} ${CHECK_CONNECTION()}`,
                true
            );
            return;
        }
        this.updateCharts();
    }

    showMessage(text, canRetry = false) {
        this.messageText.textContent = text;
        this.retryButton.hidden = !canRetry;
        this.message.hidden = false;
        this.grid.hidden = true;
    }

    updateCharts() {
        if (!this.context || !this.comparison) return;
        const context = this.comparison.context(this.context);
        for (const chart of this.charts) chart.context = context;
        this.message.hidden = true;
        this.grid.hidden = false;
    }
}

customElements.define('cm-magic-compare-statistics', MagicCompareStatistics);
