import ReactiveComponent from '../ReactiveComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { FILTERABLE_CATEGORIES } from '../../../domain/artSources/artCategories.js';
import { DEFAULT_ARTIST_CAP } from '../../../domain/artSources/ArtSearchSession.js';
import { artCategoryLabel } from './artCategoryLabels.js';

const L = localize('art-discover-filters');

function artistCaps() {
    return [
        { value: 1, label: L`1 per artist` },
        { value: 2, label: L`2 per artist` },
        { value: 3, label: L`3 per artist` },
        { value: 6, label: L`6 per artist` },
        { value: 0, label: L`Any number per artist` }
    ];
}

function renderCap({ value, label }) {
    return `<sl-option value="${value}">${label}</sl-option>`;
}

function renderCategory(id) {
    return `<sl-menu-item type="checkbox" value="${id}">
        ${artCategoryLabel(id)}
        <small slot="suffix" class="text-muted"></small>
    </sl-menu-item>`;
}

export default class ArtDiscoverFilters extends ReactiveComponent {
    get capSelect() { return this.querySelector('sl-select'); }
    get modeGroup() { return this.querySelector('sl-radio-group'); }
    get hideLabel() { return this.querySelector('.art-hide-label'); }
    get categoryItems() { return [...this.querySelectorAll('sl-menu-item')]; }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <sl-dropdown stay-open-on-select hoist placement="bottom-end">
                <sl-button slot="trigger" size="small" caret>
                    <sl-icon name="eye-slash" slot="prefix"></sl-icon>
                    <span class="art-hide-label"></span>
                </sl-button>
                <sl-menu>${FILTERABLE_CATEGORIES.map(renderCategory).join('')}</sl-menu>
            </sl-dropdown>
            <sl-select size="small" hoist value="${DEFAULT_ARTIST_CAP}"
                aria-label="${esc(L`Results per artist`)}">
                ${artistCaps().map(renderCap).join('')}
            </sl-select>
            <sl-radio-group size="small" value="artworks">
                <sl-radio-button value="artworks">
                    <sl-icon name="grid-3x3-gap" slot="prefix"></sl-icon>${L`Images`}
                </sl-radio-button>
                <sl-radio-button value="artists">
                    <sl-icon name="people" slot="prefix"></sl-icon>${L`Artists`}
                </sl-radio-button>
            </sl-radio-group>`;
    }

    bind() {
        this.on('sl-select', () => this.emitHiddenCategories());
        this.capSelect.addEventListener('sl-change', () => {
            this.emit('cm-art-cap-change', { cap: Number(this.capSelect.value) });
        });
        this.modeGroup.addEventListener('sl-change', () => {
            this.emit('cm-art-mode-change', { mode: this.modeGroup.value });
        });
    }

    emitHiddenCategories() {
        const checked = this.categoryItems.filter(item => item.checked);
        this.emit('cm-art-hidden-categories-change', {
            hiddenCategories: checked.map(item => item.value)
        });
    }

    show({ artistCap, mode, hidden }, hiddenCategories) {
        this.capSelect.value = String(artistCap);
        this.modeGroup.value = mode;
        this.hideLabel.textContent = hiddenCategories.length
            ? L`Hide (${hiddenCategories.length})`
            : L`Hide`;
        for (const item of this.categoryItems) {
            item.checked = hiddenCategories.includes(item.value);
            const count = hidden[item.value]?.toLocaleString() ?? '';
            item.querySelector('small').textContent = count;
        }
    }
}

customElements.define('cm-art-discover-filters', ArtDiscoverFilters);
