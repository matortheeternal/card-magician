import ReactiveComponent from '../ReactiveComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { renderPlainChip, renderTermChip } from './artTermChip.js';

const L = localize('art-search-terms');

function renderChips({ query, terms }) {
    return terms.length ? terms.map(renderTermChip).join('') : renderPlainChip(query);
}

export default class ArtSearchTerms extends ReactiveComponent {
    connectedCallback() {
        this.handleEvents('click', {
            clear: () => this.emit('cm-art-search', { query: '' })
        });
    }

    show(session) {
        const label = esc(L`Clear search`);
        this.hidden = !session.hasQuery;
        this.innerHTML = `
            ${renderChips(session)}
            <ltc-button variant="icon" aria-label="${label}" title="${label}"
                data-click-action="clear">
                <ltc-icon name="x-lg"></ltc-icon>
            </ltc-button>`;
    }
}

customElements.define('cm-art-search-terms', ArtSearchTerms);
