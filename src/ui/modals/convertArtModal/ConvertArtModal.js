import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import ConversionProfile, {
    DEFAULT_QUALITY, KEEP_FORMAT
} from '../../../domain/artLibrary/operations/ConversionProfile.js';
import ConvertOperation from '../../../domain/artLibrary/operations/ConvertOperation.js';
import { OUTPUT_FORMATS } from '../../../domain/artLibrary/operations/imageFormats.js';
import { imageCountLabel } from '../../components/artBrowser/imageCountLabel.js';

const L = localize('convert-art-modal');
const FIELD_IDS = ['maxWidth', 'maxHeight', 'format', 'quality'];

function formatOptions() {
    return [
        { id: KEEP_FORMAT, name: L`Keep each image's format` },
        ...OUTPUT_FORMATS.map(({ id, name }) => ({ id, name }))
    ];
}

function skipLabels() {
    return {
        conforms: count => L`Skipping ${imageCountLabel(count)} that already match.`,
        animated: count => L`Skipping ${imageCountLabel(count)} that may be animated.`,
        notIndexed: count =>
            L`Skipping ${imageCountLabel(count)} that are still being indexed.`
    };
}

function countReasons(skipped) {
    const counts = new Map();
    for (const { reason } of skipped) counts.set(reason, (counts.get(reason) ?? 0) + 1);
    return counts;
}

function renderFormField(id) {
    return `<form-field field-id="${id}"></form-field>`;
}

function toLimit(value) {
    const number = Number.parseInt(value, 10);
    return Number.isFinite(number) && number > 0 ? number : 0;
}

export default class ConvertArtModal extends Modal {
    static id = 'cm-convert-art-modal';
    capturesHotkeys = true;
    #draft = {};

    get model() { return this.#draft; }
    get summary() { return this.querySelector('.convert-summary'); }
    get convertButton() { return this.querySelector('[data-click-action="convert"]'); }
    get root() { return this.data.root ?? null; }
    get assets() { return this.root ? artLibrary.assetsOf(this.root) : this.data.assets; }

    get fields() {
        return [
            { id: 'maxWidth', label: L`Maximum width`, type: 'number', min: 0,
                placeholder: L`No limit` },
            { id: 'maxHeight', label: L`Maximum height`, type: 'number', min: 0,
                placeholder: L`No limit` },
            { id: 'format', label: L`Format`, type: 'select', options: formatOptions() },
            { id: 'quality', label: L`Quality`, type: 'number', min: 1, max: 100,
                description: L`Used for JPEG and WebP.` }
        ];
    }

    get profile() {
        const { maxWidth, maxHeight, format, quality } = this.#draft;
        return new ConversionProfile({
            maxWidth: toLimit(maxWidth),
            maxHeight: toLimit(maxHeight),
            format,
            quality: Math.min(100, toLimit(quality) || DEFAULT_QUALITY)
        });
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            convert: () => this.confirm(true),
            savePolicy: () => this.confirm(false)
        };
    }

    connectedCallback() {
        const label = this.root
            ? L`Conversion policy for ${this.root.name}`
            : L`Convert images`;
        this.title = escapeHTML(label);
        const initial = this.data.profile ?? new ConversionProfile();
        const { maxWidth, maxHeight, format, quality } = initial.save();
        this.#draft = {
            maxWidth: maxWidth || '', maxHeight: maxHeight || '', format, quality
        };
        super.connectedCallback();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', label);
        this.updateSummary();
    }

    bind() {
        super.bind();
        this.on('cm-field-changed', () => this.updateSummary());
    }

    plan() {
        return new ConvertOperation(artLibrary, this.profile).plan(this.assets);
    }

    updateSummary() {
        const operation = this.plan();
        const count = operation.items.length;
        const lines = [count
            ? L`${imageCountLabel(count)} will be converted. Originals go to the trash.`
            : L`No images need converting.`];
        const labels = skipLabels();
        for (const [reason, skipped] of countReasons(operation.skipped))
            lines.push(labels[reason](skipped));
        this.summary.textContent = lines.join(' ');
        this.convertButton.disabled = !count;
    }

    confirm(convert) {
        const operation = this.plan();
        this.close();
        const profile = this.profile;
        this.data.onConfirm({ profile, operation: convert ? operation : null });
    }

    renderBody() {
        return `
            <section class="convert-fields">
                ${FIELD_IDS.map(renderFormField).join('')}
            </section>
            <p class="convert-summary"></p>`;
    }

    renderActions() {
        const savePolicy = this.root
            ? `<sl-button data-click-action="savePolicy">${L`Save policy`}</sl-button>`
            : '';
        const convertLabel = this.root ? L`Save and convert` : L`Convert`;
        return `
            <sl-button data-click-action="close">${L`Cancel`}</sl-button>
            ${savePolicy}
            <sl-button data-click-action="convert" variant="primary">
                ${convertLabel}
            </sl-button>`;
    }
}

registerModal(ConvertArtModal);
