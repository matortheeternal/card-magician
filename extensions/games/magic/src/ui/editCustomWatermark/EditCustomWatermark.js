
const L = localize('edit-custom-watermark');

export default class EditCustomWatermark extends window.ReactiveComponent {
    #watermark = null;

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            deleteWatermark: () => this.deleteWatermark()
        });
    }

    set watermark(value) { this.#watermark = value; }
    get watermark() { return this.#watermark; }
    get model() { return this.#watermark; }

    get fields() {
        return [
            { id: 'name', label: L`Name` },
            { id: 'image', type: 'image', label: L`Image`, disableCrop: true },
            { id: 'keepColors', type: 'switch', label: L`Keep image colors` }
        ];
    }

    render() {
        this.innerHTML = (
            `<ltc-button variant="icon" aria-label="${L`Delete watermark`}"
                data-click-action="deleteWatermark">
                <ltc-icon name="x-lg"></ltc-icon>
            </ltc-button>
            <form-field field-id="image"></form-field>
            <section class="watermark-settings">
                <form-field field-id="name"></form-field>
                <form-field field-id="keepColors"></form-field>
            </section>`
        );
    }

    async deleteWatermark() {
        const confirmed = await dialog.confirm(L`Delete ${this.watermark.name}?`);
        if (!confirmed) return;
        this.emit('delete-watermark', { watermark: this.watermark });
        this.remove();
    }
}

customElements.define('cm-edit-custom-watermark', EditCustomWatermark);
