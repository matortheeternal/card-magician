import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { FILTERABLE_CATEGORIES } from '../../../domain/artSources/artCategories.js';
import { artCategoryLabel } from './artCategoryLabels.js';

const L = localize('art-discover-sidebar');

function renderMode(mode, icon, label) {
    return `<li>
        <button class="plain-button" data-click-action="mode" data-result-mode="${mode}">
            <span><ltc-icon name="${icon}"></ltc-icon> ${label}</span>
        </button>
    </li>`;
}

function renderCategory(id) {
    return `<li>
        <ltc-checkbox value="${id}">${artCategoryLabel(id)}</ltc-checkbox>
        <small class="text-muted" data-category-count="${id}"></small>
    </li>`;
}

function renderRecentSearch(query) {
    return `<li>
        <button class="plain-button" data-click-action="search"
            data-query="${esc(query)}" title="${esc(query)}">
            <span>${escapeHTML(query)}</span>
        </button>
    </li>`;
}

export default class ArtDiscoverSidebar extends ReactiveComponent {
    get modeButtons() { return [...this.querySelectorAll('[data-result-mode]')]; }
    get categoryCheckboxes() { return [...this.querySelectorAll('ltc-checkbox')]; }
    get recentSection() { return this.querySelector('.art-recent-searches'); }
    get recentList() { return this.recentSection.querySelector('ul'); }

    connectedCallback() {
        this.classList.add('art-pane');
        this.render();
        this.bind();
    }

    render() {
        const clearLabel = esc(L`Clear recent searches`);
        this.innerHTML = `
            <section>
                <header><strong>${L`Show`}</strong></header>
                <ul>
                    ${renderMode('artworks', 'grid-3x3-gap', L`Images`)}
                    ${renderMode('artists', 'people', L`Artists`)}
                </ul>
            </section>
            <section class="art-hidden-categories">
                <header><strong>${L`Hide`}</strong></header>
                <ul>${FILTERABLE_CATEGORIES.map(renderCategory).join('')}</ul>
            </section>
            <section class="art-recent-searches" hidden>
                <header>
                    <strong>${L`Recent searches`}</strong>
                    <ltc-button variant="icon" aria-label="${clearLabel}"
                        title="${clearLabel}" data-click-action="clearRecent">
                        <ltc-icon name="x-lg"></ltc-icon>
                    </ltc-button>
                </header>
                <ul></ul>
            </section>`;
    }

    bind() {
        this.handleEvents('click', {
            mode: ({ target }) => {
                const { resultMode } = target.closest('[data-result-mode]').dataset;
                this.emit('cm-art-mode-change', { mode: resultMode });
            },
            search: ({ target }) => {
                const { query } = target.closest('[data-query]').dataset;
                this.emit('cm-art-discover-query', { query });
            },
            clearRecent: () => this.emit('cm-art-recent-clear')
        });
        this.on('change', () => this.emitHiddenCategories());
    }

    emitHiddenCategories() {
        const checked = this.categoryCheckboxes.filter(checkbox => checkbox.checked);
        this.emit('cm-art-hidden-categories-change', {
            hiddenCategories: checked.map(checkbox => checkbox.value)
        });
    }

    categoryCount(id) {
        return this.querySelector(`[data-category-count="${id}"]`);
    }

    show({ mode, hidden }, hiddenCategories) {
        for (const button of this.modeButtons)
            button.setAttribute('aria-pressed', button.dataset.resultMode === mode);
        for (const checkbox of this.categoryCheckboxes) {
            const { value } = checkbox;
            checkbox.checked = hiddenCategories.includes(value);
            this.categoryCount(value).textContent = hidden[value]?.toLocaleString() ?? '';
        }
    }

    showRecentSearches(searches) {
        this.recentSection.hidden = !searches.length;
        this.recentList.innerHTML = searches.map(renderRecentSearch).join('');
    }
}

customElements.define('cm-art-discover-sidebar', ArtDiscoverSidebar);
