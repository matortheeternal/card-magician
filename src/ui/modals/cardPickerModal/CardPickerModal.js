import Modal from '../Modal.js';
import { getActiveModal, registerModal } from '../modalManager.js';
import { esc } from '../../../shared/htmlUtils.js';

const L = localize('card-picker-modal');
const ARROW_DIRECTIONS = { ArrowDown: 1, ArrowUp: -1 };

function cardTypeLine(card) {
    const front = card.front;
    if (!front) return '';
    const superType = front.superType ?? '';
    return front.subType ? `${superType} — ${front.subType}` : superType;
}

function buildEntries(cards) {
    const seen = new Set();
    const entries = [];
    for (const card of cards ?? []) {
        const name = card.name?.trim();
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const type = cardTypeLine(card);
        entries.push({
            name,
            type,
            search: `${name} ${type}`.toLowerCase()
        });
    }
    return entries.sort((a, b) => a.name.localeCompare(b.name));
}

export default class CardPickerModal extends Modal {
    static id = 'cm-card-picker-modal';
    capturesHotkeys = true;
    #entries = [];
    #selectedName = '';
    #confirmed = false;

    get searchInput() { return this.querySelector('ltc-input'); }
    get list() { return this.querySelector('cm-list-view'); }
    get emptyState() { return this.querySelector('.empty-state'); }
    get selectButton() { return this.querySelector('[data-click-action="confirm"]'); }

    get onClickHandlers() {
        return { ...super.onClickHandlers, confirm: () => this.confirm() };
    }

    connectedCallback() {
        this.title = this.data.title ?? L`Choose a card`;
        this.#entries = buildEntries(this.data.cards);
        this.#selectedName = this.data.selected ?? '';
        super.connectedCallback();
        this.list.columns = [
            { id: 'name', label: L`Name`, data: entry => entry.name },
            { id: 'type', label: L`Type`, data: entry => entry.type }
        ];
        this.applyFilter('');
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', this.title);
        void this.focusSearch();
    }

    bind() {
        super.bind();
        this.searchInput.addEventListener('input', () => {
            this.applyFilter(this.searchInput.value);
        });
        this.on('row-selected', event => {
            this.#selectedName = event.detail.row?.original?.name ?? '';
            this.updateConfirmState();
        });
        this.list.addEventListener('dblclick', () => this.confirm());
        this.on('keydown', event => this.onKeyDown(event));
    }

    async focusSearch() {
        const input = this.searchInput;
        if (!input) return;
        await Promise.resolve();
        if (getActiveModal() !== this) return;
        input.focus();
    }

    applyFilter(rawQuery) {
        const query = rawQuery.trim().toLowerCase();
        const filtered = query
            ? this.#entries.filter(entry => entry.search.includes(query))
            : this.#entries;
        this.list.rows = filtered;
        const empty = filtered.length === 0;
        this.list.hidden = empty;
        this.emptyState.hidden = !empty;
        const index = filtered.findIndex(entry => entry.name === this.#selectedName);
        const nextIndex = empty ? -1 : Math.max(index, 0);
        this.list.selection = nextIndex < 0 ? [] : [nextIndex];
        this.#selectedName = nextIndex >= 0 ? filtered[nextIndex].name : '';
        this.updateConfirmState();
    }

    updateConfirmState() {
        this.selectButton.disabled = !this.#selectedName;
    }

    onKeyDown(event) {
        if (event.defaultPrevented || event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
            return;
        }
        const offset = ARROW_DIRECTIONS[event.key];
        if (offset) {
            event.preventDefault();
            this.list.moveSelection(offset);
            return;
        }
        if (event.key === 'Enter' && this.#selectedName) {
            event.preventDefault();
            this.confirm();
        }
    }

    confirm() {
        if (!this.#selectedName) return;
        this.#confirmed = true;
        this.close();
        this.data.onSelect?.(this.#selectedName);
    }

    close() {
        super.close();
        if (!this.#confirmed) this.data.onClose?.();
    }

    renderBody() {
        return `
            <ltc-input size="small" clearable autocomplete="off"
                       placeholder="${esc(L`Search cards...`)}">
                <ltc-icon name="search" data-slot="prefix"></ltc-icon>
            </ltc-input>
            <cm-list-view tabindex="0" aria-label="${esc(L`Cards`)}"></cm-list-view>
            <p class="text-muted empty-state" hidden>${L`No matching cards.`}</p>`;
    }

    renderActions() {
        return `
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>
            <ltc-button data-click-action="confirm" color="primary">
                ${L`Select`}
            </ltc-button>`;
    }
}

registerModal(CardPickerModal);
