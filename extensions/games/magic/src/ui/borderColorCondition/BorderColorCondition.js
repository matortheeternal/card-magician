import './borderColorCondition.css';
import {
    NO_CONDITION, conditionKindOptions
} from '../../domain/borders/conditions/borderConditions.js';

const L = localize('border-color-condition');

function conditionDraft(borderColor) {
    const [condition] = borderColor.conditions ?? [];
    return { kind: condition?.kind ?? NO_CONDITION, value: condition?.value ?? '' };
}

function conditionsFrom(draft) {
    if (draft.kind === NO_CONDITION) return [];
    return [{ kind: draft.kind, value: draft.value }];
}

export default class BorderColorCondition extends window.ReactiveComponent {
    #borderColor = null;
    #draft = null;

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.addEventListener('cm-field-changed', () => this.updateConditions());
    }

    set borderColor(value) {
        this.#borderColor = value;
        this.#draft = conditionDraft(value);
    }

    get borderColor() { return this.#borderColor; }
    get model() { return this.#draft; }

    get fields() {
        return [
            {
                id: 'kind',
                type: 'select',
                label: L`Use automatically when`,
                options: conditionKindOptions()
            },
            { id: 'value', label: L`Value` },
        ];
    }

    render() {
        this.innerHTML = (
            `<form-field field-id="kind"></form-field>
            <form-field field-id="value"></form-field>`
        );
    }

    updateConditions() {
        this.borderColor.conditions = conditionsFrom(this.#draft);
    }
}

customElements.define('cm-border-color-condition', BorderColorCondition);
