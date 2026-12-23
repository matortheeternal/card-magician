import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { formatByteSize } from '../../../shared/formatByteSize.js';
import { METADATA_FIELDS } from '../../../domain/artLibrary/ArtAsset.js';
import { canCreateArtCards } from '../../../domain/card/artCards.js';
import { createCardsLabel } from '../artLibraryView/artMenus.js';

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
    if (assets.length !== 1)
        return [L`${assets.length} images selected`, formatByteSize(totalSize(assets))];
    const [asset] = assets;
    const usedBy = usageLabel(usage.get(asset.hash));
    return [asset.filename, asset.location, describeImage(asset), usedBy];
}

function createFact(text, tagName, className = '') {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text;
    return element;
}

function renderFormField(id) {
    return `<form-field field-id="${id}"></form-field>`;
}

function renderButton(action, label, attributes = '') {
    return `<sl-button size="small" outline ${attributes}
        data-click-action="${action}">${label}</sl-button>`;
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
            convert: () => this.emit('cm-art-convert'),
            openImage: () => this.emit('cm-art-open', { asset: this.assets[0] }),
            showFolder: () => this.emit('cm-art-show-folder', { asset: this.assets[0] }),
            openSource: () => this.emit('cm-art-open-source', { asset: this.assets[0] }),
            reverseSearch: () => {
                this.emit('cm-art-reverse-search', { asset: this.assets[0] });
            },
            ignore: () => this.emit('cm-art-ignore'),
            ignoreFolder: () => this.emit('cm-art-ignore-folder'),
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
            <footer>${this.renderActions()}</footer>`;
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
            <img src="${esc(asset.imageUrl)}" alt="">
        </header>`;
    }

    renderFacts() {
        const [title, ...lines] = factLines(this.assets, this.usage);
        return [
            createFact(title, 'strong'),
            ...lines.map(line => createFact(line, 'small', 'text-muted'))
        ];
    }

    renderSingleActions(single) {
        const external = platform.canOpenFilesExternally;
        return [
            external ? renderButton('openImage', L`Open`) : '',
            external ? renderButton('showFolder', L`Show in folder`) : '',
            single.sourceUrl ? renderButton('openSource', L`Open source page`) : '',
            external ? renderButton('reverseSearch', L`Search Google Lens`) : ''
        ];
    }

    renderActions() {
        const single = this.assets.length === 1 ? this.assets[0] : null;
        const createCards = canCreateArtCards(activeGame)
            ? renderButton('createCards', createCardsLabel(this.assets.length))
            : '';
        return [
            createCards,
            ...single ? this.renderSingleActions(single) : [],
            renderButton('convert', L`Convert…`),
            renderButton('ignore', L`Ignore`),
            single?.folder ? renderButton('ignoreFolder', L`Ignore folder`) : '',
            renderButton('trash', L`Move to trash`, 'variant="danger"')
        ].join('');
    }
}

customElements.define('cm-art-details', ArtDetails);
