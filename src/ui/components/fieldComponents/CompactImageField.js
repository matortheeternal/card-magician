import ImageField from './ImageField.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

const L = localize('compact-image-field');

export default class CompactImageField extends ImageField {
    static tagName = 'cm-compact-image-field';

    static matches(field) {
        return field.type === 'compactImage';
    }

    get thumbnail() {
        return this.querySelector('img');
    }

    get placeholderIcon() {
        return this.querySelector('[data-click-action="selectImage"] ltc-icon');
    }

    get clearButton() {
        return this.querySelector('[data-click-action="clearImage"]');
    }

    render() {
        if (!this.field || !this.model) return;
        this.innerHTML = (
            `<label>${this.field.label}</label>
            <div>
                <ltc-button size="small" data-click-action="selectImage">
                    <ltc-icon data-slot="prefix" name="image"></ltc-icon>
                    <img data-slot="prefix" alt="" hidden>
                    ${L`Choose image`}
                </ltc-button>
                <ltc-button variant="icon" aria-label="${L`Remove image`}"
                    data-click-action="clearImage" hidden>
                    <ltc-icon name="x-lg"></ltc-icon>
                </ltc-button>
            </div>
            <input type="file" accept="image/*" hidden>`
        );
        this.loadValue();
    }

    loadValue() {
        const imageUrl = this.value?.imageUrl;
        this.thumbnail.hidden = !imageUrl;
        this.placeholderIcon.hidden = Boolean(imageUrl);
        this.clearButton.hidden = !imageUrl;
        if (imageUrl) this.thumbnail.src = imageUrl;
    }
}

registerField(CompactImageField);
