
const L = localize('edit-custom-mana-symbol');

export default class EditCustomManaSymbol extends window.ReactiveComponent {
    static kind;
    #symbol = null;

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            deleteSymbol: () => this.deleteSymbol()
        });
    }

    set symbol(value) { this.#symbol = value; }
    get symbol() { return this.#symbol; }
    get model() { return this.#symbol; }

    get errorText() {
        return this.querySelector('.registration-error');
    }

    get preview() {
        return this.querySelector('.symbol-preview');
    }

    get previewSymbols() {
        return this.querySelector('.preview-symbols');
    }

    get fields() {
        return [...this.identityFields, ...this.kindFields];
    }

    get identityFields() {
        return [
            { id: 'name', label: L`Name` },
            { id: 'symbol', label: L`Symbol`, maxLength: 1 }
        ];
    }

    get kindFields() {
        return [];
    }

    renderFields(fields) {
        return fields
            .map(({ id }) => `<form-field field-id="${id}"></form-field>`)
            .join('');
    }

    render() {
        this.innerHTML = (
            `<header>
                <strong>${this.constructor.kind.label}</strong>
                <ltc-button variant="icon" aria-label="${L`Delete symbol`}"
                    data-click-action="deleteSymbol">
                    <ltc-icon name="x-lg"></ltc-icon>
                </ltc-button>
            </header>
            <div class="identity-fields">${this.renderFields(this.identityFields)}</div>
            <small class="registration-error" role="alert" hidden></small>
            ${this.renderFields(this.kindFields)}
            <section class="symbol-preview" hidden>
                <small>${L`Symbol Preview`}</small>
                <div class="preview-symbols"></div>
            </section>`
        );
    }

    showRegistration(error) {
        this.errorText.textContent = error;
        this.errorText.hidden = !error;
        this.preview.hidden = !this.isRegistered;
        this.previewSymbols.innerHTML = this.isRegistered ? this.renderPreview() : '';
    }

    get symbolId() {
        return this.symbol.symbol?.toUpperCase() ?? '';
    }

    get isRegistered() {
        return activeGame.customManaSymbols.find(this.symbolId)?.item === this.symbol;
    }

    renderPreview() {
        const text = this.constructor.kind.previewText(this.symbolId);
        const symbols = activeGame.symbols.parseSymbols(text, false);
        return activeGame.symbols.symbolsToHTML(symbols)
            + activeGame.symbols.symbolsToHTML(symbols, true);
    }

    async deleteSymbol() {
        const confirmed = await dialog.confirm(L`Delete ${this.symbol.name}?`);
        if (!confirmed) return;
        this.emit('delete-symbol', { symbol: this.symbol });
        this.remove();
    }
}
