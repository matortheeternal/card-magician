import ReactiveComponent from '../ReactiveComponent.js';
import { esc, escapeHTML } from '../../../shared/htmlUtils.js';
import { normalizeTag } from '../../../domain/artLibrary/artTags.js';

const L = localize('art-tag-editor');
const SUGGESTION_LIMIT = 8;

function countTags(assets) {
    const counts = new Map();
    for (const asset of assets)
        for (const tag of asset.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
}

function renderAppliedTag(tag, count, total) {
    if (count === total) {
        return `<sl-tag size="small" removable data-tag="${esc(tag)}">
            ${escapeHTML(tag)}</sl-tag>`;
    }
    return `<sl-tooltip content="${esc(L`Add to all selected images`)}">
        <sl-tag size="small" removable variant="neutral" data-tag="${esc(tag)}"
            data-click-action="addTag" class="partial-tag">
            ${escapeHTML(tag)} <small>${count}/${total}</small></sl-tag>
    </sl-tooltip>`;
}

function sharedTags(assets) {
    const [first, ...rest] = assets;
    const tags = first?.tags ?? [];
    return new Set(tags.filter(tag => rest.every(asset => asset.hasTag(tag))));
}

function renderSuggestion(tag) {
    return `<sl-tag size="small" variant="neutral" pill data-tag="${esc(tag)}"
        data-click-action="addTag">${escapeHTML(tag)}</sl-tag>`;
}

export default class ArtTagEditor extends ReactiveComponent {
    #assets = [];
    #vocabulary = [];

    get input() { return this.querySelector('sl-input'); }
    get appliedTags() { return this.querySelector('.applied-tags'); }
    get suggestions() { return this.querySelector('.tag-suggestions'); }

    connectedCallback() {
        this.render();
        this.bind();
    }

    render() {
        this.innerHTML = `
            <div class="applied-tags"></div>
            <sl-input size="small" placeholder="${esc(L`Add a tag`)}"
                autocomplete="off"></sl-input>
            <div class="tag-suggestions"></div>`;
    }

    bind() {
        this.handleEvents('click', {
            addTag: event => this.emitTag('cm-art-tag-add', event.target)
        });
        this.on('sl-remove', event => this.emitTag('cm-art-tag-remove', event.target));
        this.input.addEventListener('sl-input', () => this.renderSuggestions());
        this.input.addEventListener('keydown', event => this.onKeyDown(event));
    }

    show(assets, vocabulary) {
        this.#assets = assets;
        this.#vocabulary = vocabulary;
        this.renderApplied();
        this.renderSuggestions();
    }

    renderApplied() {
        const total = this.#assets.length;
        this.appliedTags.innerHTML = countTags(this.#assets)
            .map(([tag, count]) => renderAppliedTag(tag, count, total))
            .join('');
    }

    renderSuggestions() {
        const text = normalizeTag(this.input.value);
        const appliedToAll = sharedTags(this.#assets);
        this.suggestions.innerHTML = this.#vocabulary
            .filter(tag => !appliedToAll.has(tag) && tag.includes(text))
            .slice(0, SUGGESTION_LIMIT)
            .map(renderSuggestion)
            .join('');
    }

    onKeyDown(event) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        const tag = normalizeTag(this.input.value);
        if (!tag) return;
        this.input.value = '';
        this.emit('cm-art-tag-add', { tag });
    }

    emitTag(name, target) {
        const tag = target.closest('[data-tag]')?.dataset.tag;
        if (tag) this.emit(name, { tag });
    }
}

customElements.define('cm-art-tags', ArtTagEditor);
