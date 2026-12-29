import ReactiveComponent from '../ReactiveComponent.js';
import SuggestionCard from './SuggestionCard.js';
import SuggestionGroup from './SuggestionGroup.js';
import { renderCardLabel, renderGroupLabel } from './suggestionLabel.js';
import TagSuggestionState from './TagSuggestionState.js';

const L = localize('tag-suggestion-tree');
const ROW_HEIGHT = 32;
const TOGGLE_KEYS = new Set([' ', 'Enter']);
const LABEL_RENDERERS = new Map([
    [SuggestionGroup, renderGroupLabel],
    [SuggestionCard, renderCardLabel]
]);

function renderLabel(label, item) {
    LABEL_RENDERERS.get(item.constructor)(label, item);
}

function renderRow(row, item) {
    row.setAttribute('aria-checked', item.checkedState);
}

export default class TagSuggestionTree extends ReactiveComponent {
    static tagName = 'cm-tag-suggestion-tree';
    #state = new TagSuggestionState();

    get groups() {
        return this.#state.groups;
    }

    set groups(groups) {
        this.#state.reset(groups);
        if (this.isConnected) this.showGroups();
    }

    get tree() {
        return this.querySelector('ltc-data-tree');
    }

    get emptyMessage() {
        return this.querySelector(':scope > p');
    }

    get decisions() {
        return this.#state.decisions();
    }

    connectedCallback() {
        this.render();
        this.bind();
        this.showGroups();
    }

    bind() {
        this.on('click', event => this.click(event));
        this.on('keydown', event => this.keydown(event));
    }

    click(event) {
        if (event.target.closest('[data-chevron]')) return;
        this.toggle(this.tree.itemFor(event.target));
    }

    keydown(event) {
        if (!TOGGLE_KEYS.has(event.key)) return;
        this.toggle(this.tree.itemFor(event.target));
    }

    toggle(item) {
        if (!item) return;
        item.toggle();
        this.tree.refresh();
        this.emit('cm-suggestion-selection-change');
    }

    showGroups() {
        const items = this.#state.items;
        this.emptyMessage.hidden = items.length > 0;
        this.tree.hidden = !items.length;
        this.tree.virtualize({
            items,
            children: item => item.entries,
            label: item => item.label,
            renderLabel,
            render: renderRow,
            itemSize: ROW_HEIGHT
        });
        this.tree.scrollTop = 0;
    }

    render() {
        this.innerHTML = (
            `<p hidden>${L`No new tag suggestions for these cards.`}</p>
            <ltc-data-tree selection-mode="none"
                           aria-label="${L`Tag suggestions`}"></ltc-data-tree>`
        );
    }
}

customElements.define(TagSuggestionTree.tagName, TagSuggestionTree);
