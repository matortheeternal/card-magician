import EditCustomColor from './EditCustomColor.js';

const L = localize('edit-custom-color');

export default class EditCardskinColor extends EditCustomColor {
    get identityFields() {
        return super.identityFields.filter(field => field.id === 'symbol');
    }

    get kindFields() {
        return [this.colorPieField];
    }

    renderSource() {
        const { sourceName } = this.entry.cardskinColor;
        return `<small class="text-muted">${L`From ${sourceName}`}</small>`;
    }
}

customElements.define('cm-edit-cardskin-color', EditCardskinColor);
