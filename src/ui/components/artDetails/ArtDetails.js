import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { formatByteSize } from '../../../shared/formatByteSize.js';
import { METADATA_FIELDS } from '../../../domain/artLibrary/ArtAsset.js';
import { renderFooterActions, renderImageTools } from './artDetailsActions.js';

const L = localize('art-details');

function metadataLabels() {
    return {
        title: L`Title`,
        artist: L`Artist`,
        platform: L`Platform`,
        sourceUrl: L`Source URL`
    };
}

function tagUnion(assets) {
    const tags = new Set(assets.flatMap(asset => asset.tags));
    return [...tags].sort((a, b) => a.localeCompare(b));
}

function sharedValue(assets, field) {
    const values = new Set(assets.map(asset => asset[field]));
    return values.size === 1 ? [...values][0] : null;
}

function describeImage(asset) {
    const parts = [asset.format, formatByteSize(asset.size)];
    if (asset.width) parts.unshift(`${asset.width} × ${asset.height}`);
    return parts.join(' · ');
}

function totalSize(assets) {
    return assets.reduce((total, asset) => total + asset.size, 0);
}

function usageLabel(count) {
    if (!count) return L`Not used in this project`;
    return count === 1 ? L`Used by 1 card` : L`Used by ${count} cards`;
}

function factLines(assets, usage) {
    if (assets.length !== 1) return [formatByteSize(totalSize(assets))];
    const [asset] = assets;
    return [describeImage(asset), usageLabel(usage.get(asset.hash))];
}

function createFact(text, tagName, className = '') {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

function titleFact(assets) {
    if (assets.length !== 1)
        return createFact(L`${assets.length} images selected`, 'strong');
    const [asset] = assets;
    const fact = createFact(asset.filename, 'strong');
    fact.title = asset.location;
    return fact;
}

function renderFormField(id) {
    return `<form-field field-id="${id}"></form-field>`;
}

function openImageAction() {
    return platform.canOpenFilesExternally ? 'data-click-action="openImage"' : '';
}

function selectionKey(assets) {
    return assets.map(asset => asset.id).join(',');
}

export default class ArtDetails extends ReactiveComponent {
    assets = [];
    usage = new Map();
    model = {};
    fields = [];
    #key = null;

    get facts() { return this.querySelector('.art-facts'); }

    connectedCallback() {
        this.dataset.formProvider = '';
        this.bind();
        this.show([]);
    }

    bind() {
        this.handleEvents('click', {
            createCards: () => this.emit('cm-art-create-cards'),
            openImage: () => this.emit('cm-art-open', { asset: this.assets[0] }),
            showFolder: () => this.emit('cm-art-show-folder', { asset: this.assets[0] }),
            openSource: () => this.emit('cm-art-open-source', { asset: this.assets[0] }),
            reverseSearch: () => {
                this.emit('cm-art-reverse-search', { asset: this.assets[0] });
            },
            hide: () => this.emit('cm-art-hide'),
            trash: () => this.emit('cm-art-trash')
        });
        this.on('cm-field-changed', ({ detail }) => {
            this.emit('cm-art-metadata-change', {
                field: detail.fieldId,
                value: String(detail.newValue ?? '').trim()
            });
        });
    }

    show(assets, usage = new Map()) {
        const key = selectionKey(assets);
        this.assets = assets;
        this.usage = usage;
        if (key !== this.#key) {
            this.#key = key;
            this.render();
        }
        this.facts?.replaceChildren(...this.renderFacts());
        this.updateTags();
    }

    updateTags() {
        this.model.selection = this.assets;
        this.model.tags = tagUnion(this.assets);
        changed(this.model, 'tags');
    }

    render() {
        if (!this.assets.length) {
            const hint = L`Select images to see their details.`;
            this.innerHTML = `<p class="text-muted">${hint}</p>`;
            return;
        }
        this.prepareForm();
        this.innerHTML = `
            ${this.assets.length === 1 ? this.renderPreview() : ''}
            <section class="art-facts"></section>
            <section class="art-metadata">
                ${[...METADATA_FIELDS, 'tags'].map(renderFormField).join('')}
            </section>
            <footer>${renderFooterActions(this.assets.length)}</footer>`;
    }

    prepareForm() {
        const labels = metadataLabels();
        this.model = { selection: this.assets, tags: tagUnion(this.assets) };
        const metadataFields = METADATA_FIELDS.map(id => {
            const value = sharedValue(this.assets, id);
            this.model[id] = value ?? '';
            return {
                id, label: labels[id],
                placeholder: value === null ? L`Multiple values` : ''
            };
        });
        const tagsField = { id: 'tags', type: 'art-tags', label: L`Tags` };
        this.fields = [...metadataFields, tagsField];
    }

    renderPreview() {
        const asset = this.assets[0];
        return `<header class="art-preview">
            <img src="${esc(asset.imageUrl)}" alt="" ${openImageAction()}>
            ${renderImageTools(asset)}
        </header>`;
    }

    renderFacts() {
        const lines = factLines(this.assets, this.usage);
        return [
            titleFact(this.assets),
            ...lines.map(line => createFact(line, 'small', 'text-muted'))
        ];
    }
}

customElements.define('cm-art-details', ArtDetails);
