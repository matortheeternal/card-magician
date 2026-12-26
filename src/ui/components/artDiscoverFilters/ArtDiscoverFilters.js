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
    return `<ltc-option value="${value}">${label}</ltc-option>`;
}

function renderCategory(id) {
    return `<ltc-menu-item type="checkbox" value="${id}">
        ${artCategoryLabel(id)}
        <small data-slot="suffix" class="text-muted"></small>
    </ltc-menu-item>`;
}

export default class ArtDiscoverFilters extends ReactiveComponent {
    get capSelect() { return this.querySelector('ltc-select'); }
    get modeGroup() { return this.querySelector('ltc-radio-group'); }
    get hideLabel() { return this.querySelector('.art-hide-label'); }
    get categoryItems() { return [...this.querySelectorAll('ltc-menu-item')]; }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <ltc-dropdown stay-open-on-select placement="bottom-end">
                <ltc-button data-slot="trigger" size="small" caret>
                    <ltc-icon name="eye-slash" data-slot="prefix"></ltc-icon>
                    <span class="art-hide-label"></span>
                </ltc-button>
                <ltc-menu>${FILTERABLE_CATEGORIES.map(renderCategory).join('')}</ltc-menu>
            </ltc-dropdown>
            <ltc-select size="small" value="${DEFAULT_ARTIST_CAP}"
                aria-label="${esc(L`Results per artist`)}">
                ${artistCaps().map(renderCap).join('')}
            </ltc-select>
            <ltc-radio-group size="small" value="artworks">
                <ltc-radio variant="button" value="artworks">
                    <ltc-icon name="grid-3x3-gap" data-slot="prefix"></ltc-icon>
                    ${L`Images`}
                </ltc-radio>
                <ltc-radio variant="button" value="artists">
                    <ltc-icon name="people" data-slot="prefix"></ltc-icon>${L`Artists`}
                </ltc-radio>
            </ltc-radio-group>`;
    }

    bind() {
        this.on('ltc-select', () => this.emitHiddenCategories());
        this.capSelect.addEventListener('change', () => {
            this.emit('cm-art-cap-change', { cap: Number(this.capSelect.value) });
        });
        this.modeGroup.addEventListener('change', () => {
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
