import './ProjectInspections.js';
import ReactiveComponent from '../ReactiveComponent.js';
import html from './cardList.html.js';
import {
    openProject,
    onActiveProjectChanged,
    selectCard,
} from '../../../domain/projects/projectManager.js';
import { executeAction, registerAction } from '../../systems/actionSystem.js';
import ImageFieldValue from '../../../domain/card/ImageFieldValue.js';
import { AUTO_TEMPLATE } from '../../../domain/template/autoTemplate.js';
import { canCreateArtCards, createArtCard } from '../../../domain/card/artCards.js';
import { openModal } from '../../modals/modalManager.js';
import * as history from '../../systems/historySystem.js';
import {
    flushPendingCardEdits,
    flushPendingCardSaves
} from '../../systems/cardEditingSystem.js';
import { registerHotkey } from '../../systems/hotkeyBindings.js';
import CardContextMenu from '../../menus/CardContextMenu.js';
import { moveCardsToProject } from '../../../domain/projects/cardMover.js';
import { getVisibleCardListColumns } from '../../cardListColumns/cardListColumns.js';
import { columnLayouts } from '../../cardListColumns/columnPreferences.js';
import { describeSort } from './sortStatus.js';

const L = localize('card-list');
const report = createReporter({ unit: 'CardList' });
const cardContextMenu = new CardContextMenu();

export default class CardList extends ReactiveComponent {
    selectionUpdate = Promise.resolve();
    #selectionRequest;
    #problemsPosition = 70;
    #filterWaiting = false;

    connectedCallback() {
        this.render();
        this.bind();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.hotkeys.forEach(binding => binding.remove());
    }

    bind() {
        this.hotkeys = [
            registerHotkey(
                'cards', 'select-previous-card', () => L`Select previous card`, 'ArrowUp',
                () => this.listView.moveSelection(-1)
            ),
            registerHotkey(
                'cards', 'select-next-card', () => L`Select next card`, 'ArrowDown',
                () => this.listView.moveSelection(1)
            )
        ];
        this.addEventListener('row-selected', event => this.onRowSelected(event));
        this.addEventListener('row-context-menu', event => this.onRowContextMenu(event));
        onActiveProjectChanged(project => {
            this.updateCards(project);
            this.watch('cards', project, 'cards', () => {
                this.updateCards(project);
            });
            this.watch('keywordIndex', project, 'keywordIndexPending', () => {
                this.updateCards(project);
            });
        });
        this.watch('columns', columnLayouts, activeGame.id, () => this.updateColumns());

        this.handleEvents('click', {
            buildFilter: () => openModal('cm-build-filter-modal'),
            addCard: () => this.addCard(),
            openProject: () => openProject(),
            toggleProblems: () => this.setProblemsOpen(this.problems.hidden)
        });
        this.handleEvents('keydown', {
            filterInputKeyDown: this.filterInputKeyDown
        });
        this.addEventListener('input', this.updateFilter.debounce(200));
        this.addEventListener('add-row-click', event => this.addCard(event));
        this.addEventListener('sort-updated', () => this.updateStatus());
        this.addEventListener('dragover', event => this.onDragOver(event));
        this.addEventListener('drop', event => this.onDrop(event));

        registerAction('filter', query => {
            this.filterInput.value = query;
            this.filterValue = query;
            this.focusFilter();
            this.updateFilter();
        });
        registerAction('toggle-filter', () => this.focusFilter());
        registerAction('add-card', () => this.addCard());
        registerAction('reveal-card', card => this.revealCard(card));
        registerAction('create-cards', cards => this.createCards(cards));
        registerAction('delete-selected-cards', () => this.deleteSelectedCards());
        registerAction('move-selected-cards', path => this.moveSelectedCards(path));
        registerAction('get-shown-cards', () => this.listView.rows);
    }

    get filterBar() { return this.querySelector('.filter-bar'); }

    get filterInput() { return this.filterBar.querySelector('ltc-input'); }

    get listView() {
        return this.querySelector('cm-list-view');
    }

    get contextMenu() {
        return this.querySelector('cm-context-menu');
    }

    get statusBar() {
        return this.querySelector('.status-bar');
    }

    get problemsSplit() {
        return this.querySelector('.problems-split');
    }

    get problems() {
        return this.querySelector('cm-project-inspections');
    }

    get problemsToggle() {
        return this.statusBar.querySelector('[data-click-action="toggleProblems"]');
    }

    setProblemsOpen(open) {
        const split = this.problemsSplit;
        if (!open && !this.problems.hidden) this.#problemsPosition = split.position;
        const restoreFocus = !open && this.problems.contains(document.activeElement);
        if (!open) this.problems.inspectionPopup.close();
        this.problems.hidden = !open;
        split.disabled = !open;
        split.position = open ? this.#problemsPosition : 100;
        this.problemsToggle.setAttribute('aria-expanded', String(open));
        const label = open ? L`Hide Problems` : L`Show Problems`;
        this.problemsToggle.setAttribute('aria-label', label);
        this.problemsToggle.closest('ltc-tooltip').content = label;
        if (restoreFocus) this.problemsToggle.focus();
    }

    get noContentPrompt() {
        return this.querySelector('.no-content-prompt');
    }

    render() {
        this.innerHTML = html;
        this.listView.rowTone = card => activeGame.cardRowTone?.(card);
        this.listView.columns = getVisibleCardListColumns(activeGame);
    }

    updateColumns() {
        this.listView.columns = getVisibleCardListColumns(activeGame);
        this.updateStatus();
    }

    getVisibleCards(cards, project) {
        this.#filterWaiting = false;
        if (!this.filterValue) return cards;
        try {
            if (activeGame.filterForDisplay) {
                const { filterValue } = this;
                const rows = activeGame.filterForDisplay(cards, filterValue, project);
                this.#filterWaiting = rows === null;
                return rows ?? cards;
            }
            return activeGame.filter(cards, this.filterValue);
        } catch (error) {
            log('user').debug('Filter error:', error);
            return cards;
        }
    }

    updateCards(project) {
        this.listView.rows = this.getVisibleCards(project.cards || [], project);
        const hasCards = Boolean(project.cards?.length);
        this.listView.hidden = !hasCards;
        this.statusBar.hidden = !hasCards;
        this.filterBar.hidden = !hasCards;
        this.noContentPrompt.hidden = hasCards;
        const canShowProblems = Boolean(hasCards && window.activeGame?.cardInspector);
        this.problemsToggle.closest('ltc-tooltip').hidden = !canShowProblems;
        if (!canShowProblems) this.setProblemsOpen(false);
        this.updateStatus();
    }

    async revealCard(card) {
        if (!activeProject.cards.includes(card)) return;
        await this.flushSelection();
        if (!this.listView.rows.includes(card)) {
            this.filterValue = '';
            this.filterInput.value = '';
            this.updateFilter();
        }
        this.listView.revealRow(card);
        await this.flushSelection();
    }

    async deleteSelectedCards() {
        log('user').info('delete selected cards');
        const cards = this.listView.selection.map(row => row.original);
        if (!cards.length) return;
        const event = new CustomEvent('cm-cards-deleted', { detail: { cards } });
        return history.execute(activeProject, event);
    }

    async moveSelectedCards(filePath) {
        log('user').info('move selected cards to', filePath);
        const cards = this.listView.selection.map(row => row.original);
        if (!cards.length) return;
        await flushPendingCardEdits();
        const movedCards = await moveCardsToProject(cards, filePath);
        if (!movedCards.length) return;
        const detail = { cards: movedCards };
        const event = new CustomEvent('cm-cards-deleted', { detail });
        return history.execute(activeProject, event);
    }

    createCards(cards) {
        if (!cards.length) return;
        const event = new CustomEvent('cm-cards-created', { detail: { cards } });
        return history.execute(activeProject, event);
    }

    async addCard() {
        log('user').info('Add card');
        const card = new activeGame.Card();
        card.front ??= {};
        card.front.template ??= AUTO_TEMPLATE;
        await this.createCards([card]);
    }

    focusFilter() {
        setTimeout(() => this.filterInput.focus());
    }

    updateFilter(event) {
        if (event) this.filterValue = event.target.value;
        log('user').info('Filtering with:', this.filterValue);
        this.updateCards(activeProject);
    }

    updateStatus() {
        log('render').debug('update project status');
        const totalCount = activeProject.cards.length;
        const visibleCount = this.listView.rows.length;
        const filterStr = this.filterValue
            ? `Showing ${visibleCount} / `
            : '';
        const totalCardsStr = `${totalCount} cards`;
        const sortStr = describeSort(this.listView.activeColumns);
        const primaryStatus = [filterStr, totalCardsStr, sortStr].join('');
        const secondaryStatus = this.listView.selection.length
            ? `${this.listView.selection.length} selected`
            : '';
        const status = this.statusBar.querySelector('.card-list-status');
        const indexStatus = this.#filterWaiting
            ? L`Waiting for keyword indexing…`
            : L`Indexing card keywords…`;
        status.textContent = activeProject.keywordIndexPending
            ? `${this.#filterWaiting ? totalCardsStr : primaryStatus} · ${indexStatus}`
            : primaryStatus;
        const selection = this.statusBar.querySelector('.card-list-selection');
        selection.textContent = secondaryStatus;
    }

    filterInputKeyDown(event) {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        this.filterValue = '';
        this.filterInput.value = '';
        this.updateFilter();
    }

    async flushSelection() {
        let update;
        do {
            update = this.selectionUpdate;
            await update;
        } while (update !== this.selectionUpdate);
    }

    onRowContextMenu(event) {
        event.stopPropagation();
        const { x, y } = event.detail;
        void this.contextMenu.open(cardContextMenu, x, y);
    }

    onRowSelected(event) {
        event.stopPropagation();
        const { row, userInitiated } = event.detail;
        const card = row?.original || null;
        const request = {};
        this.#selectionRequest = request;
        this.selectionUpdate = this.selectionUpdate.catch(() => {})
            .then(() => this.applySelection(card, request, Boolean(userInitiated)))
            .catch(error => report('selectCard', error, [card]));
    }

    async applySelection(card, request, userInitiated = false) {
        if (request !== this.#selectionRequest) return;
        await flushPendingCardSaves();
        if (request !== this.#selectionRequest) return;
        if (window.selectedProjectCard !== card) await selectCard(card);
        if (userInitiated && card) executeAction('open-card-form');
        this.updateStatus();
    }

    canDrop(event) {
        return canCreateArtCards(activeGame) && Array.from(event.dataTransfer.items)
            .some(item => item.kind === 'file' && item.type.startsWith('image'));
    }

    onDragOver(event) {
        event.dataTransfer.dropEffect = this.canDrop(event) ? 'move' : 'none';
        event.preventDefault();
        event.stopPropagation();
    }

    async onDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        if (!canCreateArtCards(activeGame)) return;
        const files = Array.from(event.dataTransfer.items).filter(item => {
            return item.kind === 'file' && item.type.startsWith('image');
        }).map(item => item.getAsFile());
        const cards = [];
        for (const file of files)
            cards.push(createArtCard(activeGame, await ImageFieldValue.fromFile(file)));
        await this.createCards(cards);
    }
}

customElements.define('cm-card-list', CardList);
