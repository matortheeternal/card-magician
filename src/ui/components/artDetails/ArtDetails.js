import ReactiveComponent from '../ReactiveComponent.js';
import platform from '../../../shared/platformAdapter.js';
import { esc } from '../../../shared/htmlUtils.js';
import { formatByteSize } from '../../../shared/formatByteSize.js';
import { METADATA_FIELDS } from '../../../domain/artLibrary/ArtAsset.js';
import { canCreateArtCards } from '../../../domain/card/artCards.js';
import '../artTagEditor/ArtTagEditor.js';

const L = localize('art-details');

function metadataLabels() {
    return {
        title: L`Title`,
        artist: L`Artist`,
        platform: L`Platform`,
        sourceUrl: L`Source URL`
    };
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

function createCardsLabel(count) {
    return count === 1 ? L`Create card` : L`Create ${count} cards`;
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

    get tagEditor() { return this.querySelector('cm-art-tags'); }
    get facts() { return this.querySelector('.art-facts'); }

    connectedCallback() {
        this.dataset.formProvider = '';
        this.bind();
        this.show([], []);
    }

    bind() {
        this.handleEvents('click', {
            createCards: () => this.emit('cm-art-create-cards'),
            convert: () => this.emit('cm-art-convert'),
            organize: () => this.emit('cm-art-organize'),
            openImage: () => this.emit('cm-art-open', { asset: this.assets[0] }),
            showFolder: () => this.emit('cm-art-show-folder', { asset: this.assets[0] }),
            openSource: () => this.openSource(),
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

    async openSource() {
        try {
            await platform.openUrl(this.assets[0].sourceUrl);
        } catch (error) {
            toast.warning(L`Could not open the source page: ${error.message}`);
        }
    }

    show(assets, vocabulary, usage = new Map()) {
        const key = selectionKey(assets);
        this.assets = assets;
        this.usage = usage;
        if (key !== this.#key) {
            this.#key = key;
            this.render();
        }
        this.facts?.replaceChildren(...this.renderFacts());
        this.tagEditor?.show(assets, vocabulary);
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
                ${METADATA_FIELDS.map(renderFormField).join('')}
            </section>
            <section class="art-tags">
                <strong>${L`Tags`}</strong>
                <cm-art-tags></cm-art-tags>
            </section>
            <footer>${this.renderActions()}</footer>`;
    }

    prepareForm() {
        const labels = metadataLabels();
        this.model = {};
        this.fields = METADATA_FIELDS.map(id => {
            const value = sharedValue(this.assets, id);
            this.model[id] = value ?? '';
            return {
                id, label: labels[id], eventKey: 'sl-change',
                placeholder: value === null ? L`Multiple values` : ''
            };
        });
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

    renderActions() {
        const single = this.assets.length === 1 ? this.assets[0] : null;
        const external = platform.canOpenFilesExternally && single;
        const createCards = canCreateArtCards(activeGame)
            ? renderButton('createCards', createCardsLabel(this.assets.length))
            : '';
        return [
            createCards,
            external ? renderButton('openImage', L`Open`) : '',
            external ? renderButton('showFolder', L`Show in folder`) : '',
            single?.sourceUrl ? renderButton('openSource', L`Open source page`) : '',
            renderButton('convert', L`Convert…`),
            renderButton('organize', L`Organize…`),
            renderButton('ignore', L`Ignore`),
            single?.folder ? renderButton('ignoreFolder', L`Ignore folder`) : '',
            renderButton('trash', L`Move to trash`, 'variant="danger"')
        ].join('');
    }
}

customElements.define('cm-art-details', ArtDetails);
