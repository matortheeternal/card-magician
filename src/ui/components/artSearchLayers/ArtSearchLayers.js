import ReactiveComponent from '../ReactiveComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import { renderPlainChip, renderTermChip } from './artTermChip.js';

const L = localize('art-search-layers');

function renderChips(query, interpretedLayers) {
    const layer = interpretedLayers.find(entry => entry.query === query);
    if (!layer) return renderPlainChip(query);
    return layer.terms.map(renderTermChip).join('');
}

function renderIconButton(icon, label, action, index) {
    return `<ltc-button variant="icon" aria-label="${esc(label)}" title="${esc(label)}"
        data-click-action="${action}" data-index="${index}">
        <ltc-icon name="${icon}"></ltc-icon>
    </ltc-button>`;
}

function renderPinnedLayer(chips, index) {
    return `<li>
        <span class="art-terms">${chips}</span>
        ${renderIconButton('pencil', L`Edit layer`, 'edit', index)}
        ${renderIconButton('x-lg', L`Remove layer`, 'remove', index)}
    </li>`;
}

function renderDraftLayer(chips) {
    return `<li class="art-draft-layer">
        <span class="art-terms">${chips}</span>
        ${renderIconButton('x-lg', L`Clear search`, 'clear', 0)}
    </li>`;
}

export default class ArtSearchLayers extends ReactiveComponent {
    connectedCallback() {
        const emitIndex = name => ({ target }) => {
            const { index } = target.closest('[data-index]').dataset;
            this.emit(name, { index: Number(index) });
        };
        this.handleEvents('click', {
            edit: emitIndex('cm-art-layer-edit'),
            remove: emitIndex('cm-art-layer-remove'),
            clear: () => this.emit('cm-art-search', { query: '' })
        });
    }

    show({ layers, draft, interpretedLayers }) {
        const items = layers.map((query, index) => {
            return renderPinnedLayer(renderChips(query, interpretedLayers), index);
        });
        if (draft) items.push(renderDraftLayer(renderChips(draft, interpretedLayers)));
        this.innerHTML = `<ol>${items.join('')}</ol>`;
        this.toggleAttribute('stacked', layers.length > 0);
        this.hidden = !items.length;
    }
}

customElements.define('cm-art-search-layers', ArtSearchLayers);
