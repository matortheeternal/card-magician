import ReactiveComponent from '../../components/ReactiveComponent.js';
import { getDefaultValue, initializeFields } from '../../systems/fieldSystem.js';
import { ACTION_FIELDS } from './bulkEditFields.js';

const TYPE_FIELDS = new Set(['superType', 'subType']);
const L = localize('automate-modal');
const VALIDATE = new Map([
    ['addTag', ({ tag }) => tag ? '' : L`Enter a tag to add.`],
    ['removeTag', ({ tag }) => tag ? '' : L`Enter a tag to remove.`],
    ['option', ({ option }) => option ? '' : L`Choose a template option.`],
    ['template', ({ template }) => template ? '' : L`Choose a template.`],
    ['findReplace', ({ findText }) => findText ? '' : L`Enter text to find.`]
]);

export default class BulkActionRow extends ReactiveComponent {
    model = {};

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        initializeFields(this.fields, this.model);
        this.render();
        this.bind();
    }

    get actionSelect() { return this.querySelector('[field-id="action"] ltc-select'); }
    get faceControl() { return this.querySelector('[field-id="face"]'); }
    get parameters() { return this.querySelector('.bulk-parameters'); }
    get removeButton() { return this.querySelector('[data-click-action="remove"]'); }

    get selectedOption() {
        return this.options.find(field => field.id === this.model.option);
    }

    get edit() {
        const { action, face, template, targetField, value, findText, replaceText }
            = this.model;
        const isType = TYPE_FIELDS.has(targetField);
        return {
            action, face, template, targetField, value,
            findText: isType ? findText.trim() : findText,
            replaceText: isType ? replaceText.trim() : replaceText,
            option: this.selectedOption,
            tag: this.model.tag.trim()
        };
    }

    get validationMessage() {
        const edit = this.edit;
        return VALIDATE.get(edit.action)?.(edit) ?? '';
    }

    render() {
        this.innerHTML = `
            <header>
                <form-field field-id="action"></form-field>
                <form-field field-id="face"></form-field>
                <ltc-button variant="icon" data-click-action="remove"
                    aria-label="${L`Remove action`}">
                    <ltc-icon name="x-lg"></ltc-icon>
                </ltc-button>
            </header>
            <div class="bulk-parameters"></div>
        `;
        this.renderParameters();
    }

    renderParameters() {
        this.fields = this.fields.filter(field => field.id !== 'value');
        const option = this.selectedOption;
        if (this.model.action === 'option' && option) {
            this.model.value = structuredClone(getDefaultValue(option));
            this.fields.push({ ...option, id: 'value', label: L`New value`,
                onChange: undefined, compact: true });
        }
        const fields = ACTION_FIELDS[this.model.action];
        this.faceControl.hidden = !fields.includes('face');
        this.parameters.innerHTML = fields
            .filter(id => id !== 'face' && (id !== 'value' || option))
            .map(id => `<form-field field-id="${id}"></form-field>`).join('');
        this.parameters.hidden = !this.parameters.childElementCount;
    }

    async focusAction() {
        await Promise.resolve();
        this.actionSelect.focus();
    }

    bind() {
        this.on('cm-field-changed', ({ detail }) => {
            if (['action', 'option'].includes(detail.fieldId)) this.renderParameters();
        });
        this.handleEvents('click', { remove: () => this.emit('cm-remove-bulk-action') });
    }
}

customElements.define('cm-bulk-action-row', BulkActionRow);
