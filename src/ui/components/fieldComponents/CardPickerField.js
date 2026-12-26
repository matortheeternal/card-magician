import FieldComponent from './FieldComponent.js';
import { emit, escapeHTML } from '../../../shared/htmlUtils.js';
import { openModal } from '../../modals/modalManager.js';
import { registerField } from '../../systems/fieldComponentRegistry.js';

const L = localize('card-picker-field');

export default class CardPickerField extends FieldComponent {
    static tagName = 'cm-card-picker';
    eventKey = 'cm-card-picked';

    static matches(field) {
        return field.type === 'card-picker';
    }

    get chooseButton() {
        return this.querySelector('[data-click-action="chooseCard"]');
    }

    get clearButton() {
        return this.querySelector('[data-click-action="clearCard"]');
    }

    bind() {
        super.bind();
        this.handleEvents('click', {
            chooseCard: () => this.openPicker(),
            clearCard: () => this.inputValue('')
        });
    }

    getChangedValue(event) {
        return event.detail;
    }

    inputValue(value) {
        emit(this, this.eventKey, value ?? '');
    }

    loadValue() {
        const name = this.value ?? '';
        const body = this.chooseButton
            .querySelector(':scope > button > [data-slot="body"]')
            ?? this.chooseButton;
        body.textContent = name || L`None`;
        this.chooseButton.classList.toggle('is-empty', !name);
        this.clearButton.hidden = !name;
    }

    openPicker() {
        const allCards = window.activeProject?.cards ?? [];
        const cards = this.field.filter ? allCards.filter(this.field.filter) : allCards;
        openModal('cm-card-picker-modal', {
            title: this.field.modalTitle ?? L`Choose a card`,
            cards,
            selected: this.value ?? '',
            onSelect: name => this.inputValue(name),
            onClose: () => this.chooseButton?.focus()
        });
    }

    render() {
        this.innerHTML = `
            <label>${escapeHTML(this.field.label)}</label>
            <div class="card-picker-controls">
                <ltc-button size="small" aria-haspopup="dialog"
                           data-click-action="chooseCard"></ltc-button>
                <ltc-button size="small" variant="outline" color="danger"
                           data-click-action="clearCard">${L`Clear`}</ltc-button>
            </div>`;
        this.loadValue();
    }
}

registerField(CardPickerField);
