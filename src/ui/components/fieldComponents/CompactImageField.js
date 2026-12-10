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
        return this.querySelector('sl-button sl-icon');
    }

    get clearButton() {
        return this.querySelector('[data-click-action="clearImage"]');
    }

    render() {
        if (!this.field || !this.model) return;
        this.innerHTML = (
            `<label>${this.field.label}</label>
            <div>
                <sl-button size="small" data-click-action="selectImage">
                    <sl-icon slot="prefix" name="image"></sl-icon>
                    <img slot="prefix" alt="" hidden>
                    ${L`Choose image`}
                </sl-button>
                <sl-icon-button name="x-lg" label="${L`Remove image`}"
                    data-click-action="clearImage" hidden></sl-icon-button>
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
