import { executeAction } from '../../systems/actionSystem.js';
import { popState, pushState, registerState } from '../../systems/navigationSystem.js';
import { bindDrawerSwipe } from '../../systems/drawerSwipe.js';
import './StatisticsCards.js';
import '../packScale/PackScale.js';
import ReactiveComponent from '../ReactiveComponent.js';
import { onActiveProjectChanged } from '../../../domain/projects/projectManager.js';
import {
    prepareStatisticsRecordsAsync
} from '../../../domain/statistics/prepareStatisticsRecords.js';

const L = localize('project-statistics');
const report = createReporter({ unit: 'ProjectStats' });
const DRAWER_QUERY = '(max-width: 1080px)';

function nextPaint() {
    return new Promise(resolve => {
        requestAnimationFrame(() => setTimeout(resolve, 0));
    });
}

function cardCountLabel(count) {
    if (count === 1) return L`${count} card`;
    return L`${count} cards`;
}

function createPage(page) {
    const element = document.createElement(page.component);
    element.dataset.pageId = page.id;
    return element;
}

function createPageButton(page) {
    const button = document.createElement('ltc-button');
    button.dataset.pageId = page.id;
    button.dataset.clickAction = 'showPage';
    button.textContent = page.label;
    return button;
}

function createUnsupportedMessage() {
    const message = document.createElement('p');
    message.textContent = L`This game does not provide statistics yet.`;
    return message;
}

function createPages(pages) {
    if (!pages.length) return [createUnsupportedMessage()];
    return pages.map(createPage);
}

function pageId(event) {
    return event.target.closest('[data-page-id]').dataset.pageId;
}

export default class ProjectStats extends ReactiveComponent {
    packs = 1;
    #dirty = false;
    #refreshId = 0;

    get workspaceTabs() { return document.querySelector('#workspace-tabs'); }
    get scrollRegion() { return this.querySelector('.stats-main'); }
    get pageContainer() { return this.querySelector('.stats-page'); }
    get pageToggle() { return this.querySelector('.stats-page-toggle'); }
    get pageButtons() { return this.pageToggle.querySelectorAll('ltc-button'); }
    get pages() { return this.pageContainer.querySelectorAll('[data-page-id]'); }
    get activePage() {
        return this.pageContainer.querySelector('[data-page-id]:not([hidden])');
    }
    get scope() { return this.querySelector('.stats-scope'); }
    get summary() { return this.querySelector('.stats-summary'); }
    get emptyMessage() { return this.querySelector('.stats-empty'); }
    get loader() { return this.querySelector('cm-loader'); }
    get cardsPanel() { return this.querySelector('cm-statistics-cards'); }
    get charts() { return this.querySelectorAll('cm-chart'); }
    get packScales() { return this.querySelectorAll('cm-pack-scale'); }
    get isMobileLayout() { return document.body.classList.contains('layout-mobile'); }
    get isDrawerMode() { return this.isMobileLayout || this.drawerMedia.matches; }
    get isPanelHidden() {
        const panel = this.closest('ltc-view');
        return Boolean(panel && !panel.active);
    }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <section class="stats-main" aria-label="${L`Project statistics`}">
                <header class="stats-header">
                    <div><h1>${L`Project statistics`}</h1>
                        <p class="stats-summary"></p></div>
                    <ltc-button-group class="stats-page-toggle"
                        label="${L`Statistics page`}" hidden></ltc-button-group>
                </header>
                <p class="stats-scope" hidden></p>
                <p class="stats-empty" hidden>
                    ${L`Add cards or open a project to see statistics.`}
                </p>
                <cm-loader hidden></cm-loader>
                <div class="stats-page"></div>
            </section>
            <cm-statistics-cards class="drawer-right"></cm-statistics-cards>`;
    }

    bind() {
        this.handleEvents('click', {
            showPage: event => this.showPage(pageId(event))
        });
        this.on('pack-scale-changed', event => this.changePackScale(event.detail.packs));
        this.on('chart-selection', event => this.showSelection(event));
        this.on('selection-cleared', () => this.closeDrawer());
        this.on('card-activated', event => this.openListedCard(event));
        this.on('chart-card-activated', event => this.openChartCard(event));
        this.scrollRegion.addEventListener('click', event => this.onMainClick(event));
        this.drawerMedia = window.matchMedia(DRAWER_QUERY);
        this.onDrawerMediaChange = () => {
            if (!this.isDrawerMode) this.closeDrawer();
        };
        this.drawerMedia.addEventListener('change', this.onDrawerMediaChange);
        this.onKeyDown = event => {
            if (event.key === 'Escape') this.closeDrawer();
        };
        document.addEventListener('keydown', this.onKeyDown);
        this.unsubscribeProject = onActiveProjectChanged(project => {
            this.observeProject(project);
        });
        registerState('stats-cards', {
            onEnter: () => this.cardsPanel.classList.add('open'),
            onExit: () => this.cardsPanel.classList.remove('open')
        });
        this.unbindSwipe = bindDrawerSwipe(this.cardsPanel, {
            direction: 'right',
            onClose: () => popState()
        });
    }

    openDrawer() {
        if (!this.isDrawerMode || this.cardsPanel.classList.contains('open')) return;
        if (this.isMobileLayout) return pushState('stats-cards');
        this.cardsPanel.classList.add('open');
    }

    closeDrawer() {
        if (!this.cardsPanel.classList.contains('open')) return;
        if (this.isMobileLayout) return popState();
        this.cardsPanel.classList.remove('open');
    }

    onMainClick(event) {
        if (!this.isDrawerMode || !this.cardsPanel.classList.contains('open')) return;
        if (event.target.closest('[data-chart-selection]')) return;
        this.closeDrawer();
    }

    showSelection(event) {
        if (event.detail.project !== this.project) return;
        this.cardsPanel.showSelection(event.detail);
        this.openDrawer();
    }

    openListedCard(event) {
        if (event.target !== this.cardsPanel) return;
        this.openCard(event.detail.card);
    }

    openChartCard(event) {
        if (event.detail.project !== this.project) return;
        this.openCard(event.detail.card);
    }

    openCard(card) {
        if (!this.project.cards.includes(card)) {
            this.activePage?.openCard?.(card);
            return;
        }
        this.closeDrawer();
        this.workspaceTabs.value = 'cards';
        executeAction('reveal-card', card)
            .catch(error => report('openCard', error, [card]));
    }

    disconnectedCallback() {
        this.#refreshId++;
        super.disconnectedCallback();
        this.drawerMedia?.removeEventListener('change', this.onDrawerMediaChange);
        document.removeEventListener('keydown', this.onKeyDown);
        this.unbindSwipe?.();
        this.unsubscribeProject?.();
    }

    updateGame(game) {
        if (this.game === game) return;
        this.game = game;
        this.packs = 1;
        const pages = game?.statisticsPages ?? [];
        this.pageToggle.replaceChildren(...pages.map(createPageButton));
        this.pageToggle.hidden = pages.length < 2;
        this.pageContainer.replaceChildren(...createPages(pages));
        this.showPage(pages[0]?.id);
    }

    showPage(pageId) {
        for (const page of this.pages) page.hidden = page.dataset.pageId !== pageId;
        for (const button of this.pageButtons)
            button.color = button.dataset.pageId === pageId ? 'primary' : 'default';
        this.cardsPanel.clear();
        this.closeDrawer();
        this.updateActivePage();
    }

    updateActivePage() {
        this.activePage?.updateContext?.(this.context);
        this.updateScope();
    }

    updateScope() {
        this.scope.textContent = this.activePage?.describeScope?.(this.context) || '';
        this.scope.hidden = !this.scope.textContent;
    }

    changePackScale(packs) {
        this.packs = packs;
        for (const scale of this.packScales) scale.packs = packs;
        this.refresh();
    }

    observeProject(project) {
        this.project = project;
        this.context = null;
        this.updateGame(window.activeGame);
        for (const chart of this.charts) chart.clear();
        this.watch('project-statistics', project, this.game.statistics.projectProperties,
                   () => this.refresh());
        this.refresh();
    }

    activate() {
        if (this.#dirty) return this.refresh();
    }

    setLoading(loading) {
        this.loader.hidden = !loading;
        this.pageContainer.hidden = loading;
        if (!loading) return;
        this.emptyMessage.hidden = true;
        this.scope.hidden = true;
        this.summary.textContent = '';
    }

    async refresh() {
        if (this.isPanelHidden) {
            this.#dirty = true;
            this.#refreshId++;
            return;
        }
        const id = ++this.#refreshId;
        const isCurrent = () =>
            id === this.#refreshId && this.isConnected && !this.isPanelHidden;
        this.#dirty = false;
        this.cardsPanel.clear();
        this.closeDrawer();
        this.setLoading(true);
        await nextPaint();
        if (!isCurrent()) {
            if (this.isPanelHidden) this.#dirty = true;
            return;
        }
        const registry = this.game.statistics;
        const filter = (cards, expression) => this.game.filter(cards, expression);
        const prepared = await prepareStatisticsRecordsAsync(
            registry, this.project, filter, this.packs, isCurrent
        );
        if (!prepared || !isCurrent()) {
            if (this.isPanelHidden) this.#dirty = true;
            return;
        }
        this.applyPrepared(registry, prepared);
    }

    applyPrepared(registry, prepared) {
        this.context = { registry, project: this.project, ...prepared };
        this.summary.textContent = cardCountLabel(prepared.records.length);
        this.emptyMessage.hidden = prepared.records.length > 0;
        this.setLoading(false);
        this.updateActivePage();
        for (const chart of this.charts) chart.requestUpdate();
    }
}

customElements.define('cm-project-stats', ProjectStats);
