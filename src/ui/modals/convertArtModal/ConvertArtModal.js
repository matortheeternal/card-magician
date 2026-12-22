import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import { artLibrary } from '../../../domain/artLibrary/ArtLibrary.js';
import ConversionProfile, {
    CUSTOM_PRESET, DEFAULT_PRESET, DEFAULT_QUALITY, KEEP_FORMAT, PRESETS
} from '../../../domain/artLibrary/operations/ConversionProfile.js';
import ConvertOperation from '../../../domain/artLibrary/operations/ConvertOperation.js';
import { OUTPUT_FORMATS } from '../../../domain/artLibrary/operations/imageFormats.js';
import { imageCountLabel } from '../../components/artBrowser/imageCountLabel.js';

const L = localize('convert-art-modal');
const CUSTOM_FIELD_IDS = ['maxWidth', 'maxHeight', 'format', 'quality'];
const SHORT_SIDE = PRESETS[DEFAULT_PRESET].maxShortSide;

function presetOptions() {
    return [
        { id: 'webp', name: L`Shrink large images and PNGs (high quality)` },
        { id: 'webp-lossless', name: L`Shrink large images and PNGs (lossless PNGs)` },
        { id: CUSTOM_PRESET, name: L`Custom` }
    ];
}

function presetDescriptions() {
    const scaled = [
        L`Images over ${SHORT_SIDE} pixels on their shorter side are scaled down.`,
        L`Scaled images are saved as high-quality WebP.`
    ];
    const untouched = L`Other JPEG and WebP images are left as they are.`;
    const lossless = L`PNG and BMP images become lossless WebP, keeping every detail.`;
    return {
        webp: [...scaled, L`PNG and BMP images become high-quality WebP.`, untouched],
        'webp-lossless': [...scaled, lossless, untouched],
        [CUSTOM_PRESET]: [L`Choose the size limits, format and quality yourself.`]
    };
}

function formatOptions() {
    return [
        { id: KEEP_FORMAT, name: L`Keep each image's format` },
        ...OUTPUT_FORMATS.map(({ id, name }) => ({ id, name }))
    ];
}

function conformsLabel(profile) {
    if (profile.shrinkOnly)
        return count => L`Leaving ${imageCountLabel(count)} that are small enough.`;
    return count => L`Skipping ${imageCountLabel(count)} that already match.`;
}

function skipLabels(profile) {
    return {
        conforms: conformsLabel(profile),
        animated: count => L`Skipping ${imageCountLabel(count)} that may be animated.`,
        notIndexed: count =>
            L`Skipping ${imageCountLabel(count)} that are still being indexed.`
    };
}

function initialDraft({ preset, maxWidth, maxHeight, format, quality }) {
    return {
        preset, maxWidth: maxWidth || '', maxHeight: maxHeight || '', format, quality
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
    get customFields() { return this.querySelector('.convert-custom'); }
    get presetDescription() { return this.querySelector('.convert-preset-description'); }
    get isCustom() { return this.#draft.preset === CUSTOM_PRESET; }
    get root() { return this.data.root ?? null; }
    get assets() { return this.root ? artLibrary.assetsOf(this.root) : this.data.assets; }

    get fields() {
        return [
            { id: 'preset', label: L`Preset`, type: 'select', options: presetOptions() },
            { id: 'maxWidth', label: L`Maximum width`, type: 'number', min: 0,
                placeholder: L`No limit` },
            { id: 'maxHeight', label: L`Maximum height`, type: 'number', min: 0,
                placeholder: L`No limit` },
            { id: 'format', label: L`Format`, type: 'select', options: formatOptions() },
            { id: 'quality', label: L`Quality`, type: 'number', min: 1, max: 100,
                description: L`Used for JPEG and WebP. WebP at 100 is lossless.` }
        ];
    }

    get profile() {
        if (!this.isCustom) return new ConversionProfile({ preset: this.#draft.preset });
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
        const initial = this.data.profile
            ?? new ConversionProfile({ preset: DEFAULT_PRESET });
        this.#draft = initialDraft(initial);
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

    showPreset() {
        this.customFields.hidden = !this.isCustom;
        const lines = presetDescriptions()[this.#draft.preset];
        this.presetDescription.textContent = lines.join(' ');
    }

    updateSummary() {
        this.showPreset();
        const operation = this.plan();
        const count = operation.items.length;
        const lines = [count
            ? L`${imageCountLabel(count)} will be converted. Originals go to the trash.`
            : L`No images need converting.`];
        const labels = skipLabels(operation.profile);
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
            ${renderFormField('preset')}
            <p class="convert-preset-description"></p>
            <section class="convert-fields convert-custom" hidden>
                ${CUSTOM_FIELD_IDS.map(renderFormField).join('')}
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
