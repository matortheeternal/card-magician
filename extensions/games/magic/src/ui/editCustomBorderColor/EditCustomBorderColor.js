import '../borderColorCondition/BorderColorCondition.js';

const L = localize('edit-custom-border-color');

export default class EditCustomBorderColor extends window.ReactiveComponent {
    #borderColor = null;

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            deleteBorderColor: () => this.deleteBorderColor()
        });
    }

    set borderColor(value) { this.#borderColor = value; }
    get borderColor() { return this.#borderColor; }
    get model() { return this.#borderColor; }

    get fields() {
        return [
            { id: 'name', label: L`Name` },
            { id: 'color', type: 'color', label: L`Color` },
        ];
    }

    render() {
        this.innerHTML = (
            `<ltc-button variant="icon" aria-label="${L`Delete border color`}"
                data-click-action="deleteBorderColor">
                <ltc-icon name="x-lg"></ltc-icon>
            </ltc-button>
            <form-field field-id="name"></form-field>
            <form-field field-id="color"></form-field>`
        );
        this.append(this.createCondition());
    }

    createCondition() {
        const condition = document.createElement('cm-border-color-condition');
        condition.borderColor = this.borderColor;
        return condition;
    }

    async deleteBorderColor() {
        const confirmed = await dialog.confirm(L`Delete ${this.borderColor.name}?`);
        if (!confirmed) return;
        this.emit('delete-border-color', { borderColor: this.borderColor });
        this.remove();
    }
}

customElements.define('cm-edit-custom-border-color', EditCustomBorderColor);
