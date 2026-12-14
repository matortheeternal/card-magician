import { getCardModels } from '../../domain/cardModels.js';
import { buildCardEstimates } from './cardEstimatesData.js';
import { CARD_ESTIMATE_SETTING_KEYS } from './cardEstimateSettings.js';

const L = localize('game-magic-card-estimates');
const SMOKE_TESTING = appEnvironment.args.includes('--run-smoke-tests');
const REFRESH_DELAY = SMOKE_TESTING ? 30 : 200;

function buildHtml() {
    return (
        `<section aria-label="${L`Card estimates`}">
            <sl-tooltip class="speed-tooltip" hoist hidden>
                <div class="speed-estimate" tabindex="0">
                    <header>
                        <small>${L`Estimated Speed`}</small>
                        <small class="speed-band"></small>
                    </header>
                    <div class="speed-bar" role="meter"
                         aria-label="${L`Estimated Speed`}"
                         aria-valuemin="-30" aria-valuemax="30">
                        <div class="speed-center"></div>
                        <div class="speed-fill"></div>
                        <div class="speed-marker"></div>
                    </div>
                    <div class="speed-scale">
                        <small>${L`Slow`}</small>
                        <small>${L`Fast`}</small>
                    </div>
                </div>
            </sl-tooltip>
            <div class="estimates-metrics" hidden>
                <sl-tooltip class="win-rate-tooltip" hoist hidden>
                    <div class="estimate-metric" tabindex="0">
                        <small>${L`Estimated WR%`}</small>
                        <strong class="win-rate-value"></strong>
                    </div>
                </sl-tooltip>
                <sl-tooltip class="power-score-tooltip" hoist hidden>
                    <div class="estimate-metric" tabindex="0">
                        <small>${L`Power Score`}</small>
                        <strong class="power-score-value"></strong>
                    </div>
                </sl-tooltip>
            </div>
        </section>`
    );
}

export default class MagicCardEstimates extends ReactiveComponent {
    #card = null;
    #timer = null;
    #cardWatchers = [];

    connectedCallback() {
        this.hidden = true;
        this.render();
        this.bindConfig();
        this.bindCard();
        this.refresh();
    }

    disconnectedCallback() {
        this.stop();
        this.clearCardWatchers();
        super.disconnectedCallback();
    }

    get card() {
        return this.#card;
    }

    set card(card) {
        this.#card = card;
        if (!this.isConnected) return;
        this.bindCard();
        this.refresh();
    }

    get speedTooltip() {
        return this.querySelector('.speed-tooltip');
    }

    get speedSection() {
        return this.querySelector('.speed-estimate');
    }

    get speedBand() {
        return this.querySelector('.speed-band');
    }

    get speedBar() {
        return this.querySelector('.speed-bar');
    }

    get speedFill() {
        return this.querySelector('.speed-fill');
    }

    get speedMarker() {
        return this.querySelector('.speed-marker');
    }

    get metricsSection() {
        return this.querySelector('.estimates-metrics');
    }

    get winRateTooltip() {
        return this.querySelector('.win-rate-tooltip');
    }

    get winRateValue() {
        return this.querySelector('.win-rate-value');
    }

    get powerScoreTooltip() {
        return this.querySelector('.power-score-tooltip');
    }

    get powerScoreValue() {
        return this.querySelector('.power-score-value');
    }

    render() {
        this.innerHTML = buildHtml();
    }

    clearCardWatchers() {
        for (const watcher of this.#cardWatchers) watcher.remove();
        this.#cardWatchers = [];
    }

    bindConfig() {
        const config = window.activeGame?.config;
        if (!config) return;
        this.watch('estimates-config', config, CARD_ESTIMATE_SETTING_KEYS,
                   () => this.refresh());
    }

    bindCard() {
        this.stop();
        this.clearCardWatchers();
        const card = this.#card;
        const game = window.activeGame;
        if (!card || !game?.oracleAssistance) return;
        const schedule = () => this.schedule();
        const project = window.activeProject;
        if (project) {
            this.#cardWatchers.push(this.watch(
                'estimates-project', project, game.oracleAssistance.definitionFields,
                schedule
            ));
        }
        this.#cardWatchers.push(this.watch('estimates-card', card, ['front', 'back'],
                                           () => {
                                               this.bindCard();
                                               this.schedule();
                                           }));
        const models = getCardModels(card);
        for (let i = 0; i < models.length; i++) {
            this.#cardWatchers.push(
                this.watch(`estimates-model-${i}`, models[i], null, schedule)
            );
        }
    }

    schedule() {
        this.stop();
        this.#timer = setTimeout(() => this.refresh(), REFRESH_DELAY);
    }

    stop() {
        clearTimeout(this.#timer);
        this.#timer = null;
    }

    refresh() {
        this.stop();
        if (!this.isConnected) return;
        const estimates = buildCardEstimates(
            this.#card, window.activeGame, window.activeProject
        );
        this.hidden = !estimates;
        if (!estimates) return;
        this.updateSpeed(estimates.speed);
        this.updateMetric(this.winRateTooltip, this.winRateValue, estimates.winRate);
        this.updateMetric(
            this.powerScoreTooltip, this.powerScoreValue, estimates.powerScore
        );
        this.metricsSection.hidden = !(estimates.winRate || estimates.powerScore);
    }

    updateSpeed(speed) {
        this.speedTooltip.hidden = !speed;
        if (!speed) return;
        this.speedTooltip.content = speed.tooltip;
        this.speedSection.dataset.direction = speed.direction;
        this.speedSection.style.setProperty('--speed-mix', `${speed.mixPercent}%`);
        this.speedBand.textContent = speed.label;
        this.speedBar.setAttribute('aria-valuenow', String(Math.round(-speed.score)));
        this.speedBar.setAttribute('aria-valuetext', `${speed.label}`);
        this.speedFill.style.left = `${speed.fillStartPercent}%`;
        this.speedFill.style.width = `${speed.fillWidthPercent}%`;
        this.speedMarker.style.left = `${speed.positionPercent}%`;
    }

    updateMetric(tooltip, valueElement, estimate) {
        tooltip.hidden = !estimate;
        if (!estimate) return;
        tooltip.content = estimate.tooltip;
        valueElement.textContent = estimate.formatted;
    }
}

customElements.define('cm-magic-card-estimates', MagicCardEstimates);
