import './ProjectInspections.js';
import ReactiveComponent from '../ReactiveComponent.js';
import html from './cardList.html.js';
import {
    openProject,
    onActiveProjectChanged,
    selectCard,
} from '../../../domain/projects/projectManager.js';
import { executeAction, registerAction } from '../../systems/actionSystem.js';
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
import { handleImageDragOver, readDroppedImageCards } from './cardListDrop.js';
import {
    applyModeChrome,
    buildCreateEvent,
    buildDeleteEvent,
    createNewItemForMode,
    formatListStatus,
    getRowsForMode,
    initialModeForProject,
    nextCardListMode
} from './cardListModes.js';

const L = localize('card-list');
const report = createReporter({ unit: 'CardList' });
const cardContextMenu = new CardContextMenu();

export default class CardList extends ReactiveComponent {
    selectionUpdate = Promise.resolve();
    #selectionRequest;
    #problemsPosition = 70;
    #filterWaiting = false;
    #mode = 'cards';
    #counts = { totalCards: 0, remainingSlots: 0, totalSlots: 0 };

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
            this.#mode = initialModeForProject(project);
            applyModeChrome(this, this.#mode);
            this.updateCards(project);
            this.watch('cards', project, 'cards', () => this.updateCards(project));
            this.watch('skeleton', project, 'skeleton', () => this.updateCards(project));
            this.watch('keywordIndex', project, 'keywordIndexPending', () => {
                this.updateCards(project);
            });
        });
        this.watch('columns', columnLayouts, activeGame.id, () => this.updateColumns());

        this.handleEvents('click', {
            buildFilter: () => openModal('cm-build-filter-modal'),
            setMode: event => {
                const mode = event.target.closest?.('[data-mode]')?.dataset.mode;
                if (mode) this.setMode(mode);
            },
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
        this.addEventListener('dragover', handleImageDragOver);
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
        registerAction('get-shown-cards', () => this.listView.rows.filter(
            row => !row.isSkeletonSlot
        ));
        registerAction('get-card-list-mode', () => this.#mode);
        registerAction('set-card-list-mode', mode => this.setMode(mode));
    }

    get mode() { return this.#mode; }

    get filterBar() { return this.querySelector('.filter-bar'); }

    get filterInput() { return this.filterBar.querySelector('ltc-input'); }

    get modeButtons() { return this.filterBar.querySelectorAll('.mode-button'); }

    get modeBanner() { return this.querySelector('.mode-banner'); }

    get listView() { return this.querySelector('cm-list-view'); }
    get contextMenu() { return this.querySelector('cm-context-menu'); }
    get statusBar() { return this.querySelector('.status-bar'); }
    get problemsSplit() { return this.querySelector('.problems-split'); }
    get problems() { return this.querySelector('cm-project-inspections'); }
    get problemsToggle() {
        return this.statusBar.querySelector('[data-click-action="toggleProblems"]');
    }
    get noContentPrompt() { return this.querySelector('.no-content-prompt'); }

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

    render() {
        this.innerHTML = html;
        this.listView.rowTone = card => activeGame.cardRowTone?.(card);
        this.listView.columns = getVisibleCardListColumns(activeGame);
        applyModeChrome(this, this.#mode);
    }

    cycleMode() {
        this.setMode(nextCardListMode(this.#mode));
    }

    setMode(mode) {
        if (this.#mode === mode) return;
        this.#mode = mode;
        applyModeChrome(this, this.#mode);
        this.updateCards(activeProject);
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
        const { rows, totalCards, remainingSlots, totalSlots } = getRowsForMode(
            this.#mode, project
        );
        this.#counts = { totalCards, remainingSlots, totalSlots };
        this.listView.rows = this.getVisibleCards(rows, project);
        const showEmptyPrompt = this.#mode !== 'skeleton' && !rows.length;
        this.listView.hidden = showEmptyPrompt;
        this.statusBar.hidden = showEmptyPrompt;
        this.filterBar.hidden = false;
        this.noContentPrompt.hidden = !showEmptyPrompt;
        const canShowProblems = Boolean(totalCards && window.activeGame?.cardInspector);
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
        const selected = this.listView.selection.map(row => row.original);
        const event = buildDeleteEvent(this.#mode, selected);
        if (!event) return;
        return history.execute(activeProject, event);
    }

    async moveSelectedCards(filePath) {
        log('user').info('move selected cards to', filePath);
        if (this.#mode === 'skeleton') return;
        const cards = this.listView.selection
            .map(row => row.original)
            .filter(card => !card.isSkeletonSlot);
        if (!cards.length) return;
        await flushPendingCardEdits();
        const movedCards = await moveCardsToProject(cards, filePath);
        if (!movedCards.length) return;
        const detail = { cards: movedCards };
        const event = new CustomEvent('cm-cards-deleted', { detail });
        return history.execute(activeProject, event);
    }

    createCards(cards) {
        const event = buildCreateEvent(this.#mode, cards);
        if (!event) return;
        return history.execute(activeProject, event);
    }

    async addCard() {
        log('user').info('Add card');
        await this.createCards([createNewItemForMode(this.#mode)]);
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
        const status = this.statusBar.querySelector('.card-list-status');
        status.textContent = formatListStatus({
            mode: this.#mode,
            counts: this.#counts,
            visibleCount: this.listView.rows.length,
            filterValue: this.filterValue,
            sortStr: describeSort(this.listView.activeColumns),
            pending: activeProject.keywordIndexPending,
            filterWaiting: this.#filterWaiting
        });
        const count = this.listView.selection.length;
        const selection = this.statusBar.querySelector('.card-list-selection');
        selection.textContent = count ? `${count} selected` : '';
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

    async onDrop(event) {
        const cards = await readDroppedImageCards(event);
        await this.createCards(cards);
    }
}

customElements.define('cm-card-list', CardList);
