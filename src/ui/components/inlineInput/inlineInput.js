export default class InlineInput extends HTMLElement {
    constructor() {
        super();
        this.innerHTML = '<input type="text" />';
        this.inputElement = this.querySelector('input');
    }

    get value() {
        return this.inputElement.value;
    }

    set value(val) {
        this.inputElement.value = val ?? '';
    }
}

customElements.define('cm-inline-input', InlineInput);
