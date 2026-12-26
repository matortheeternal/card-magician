
const L = localize('edit-custom-stamp');

export default class EditCustomStamp extends window.ReactiveComponent {
    #stamp = null;

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
        this.showPreview();
    }

    bind() {
        this.handleEvents('click', {
            deleteStamp: () => this.deleteStamp()
        });
        this.addEventListener('cm-field-changed', event => {
            if (event.detail.fieldId === 'mask') this.applyMaskBacking();
        });
    }

    set stamp(value) { this.#stamp = value; }
    get stamp() { return this.#stamp; }
    get model() { return this.#stamp; }

    get preview() {
        return this.querySelector('.stamp-preview');
    }

    get holoPreview() {
        return this.querySelector('.stamp-preview img.holo');
    }

    get flatPreview() {
        return this.querySelector('.stamp-preview img.flat');
    }

    get fields() {
        return [
            { id: 'name', label: L`Name` },
            { id: 'image', type: 'image', label: L`Image`, disableCrop: true },
            {
                id: 'mask',
                type: 'select',
                label: L`Mask`,
                options: activeGame.stamps.masks.map(({ id, name }) => ({ id, name }))
            },
            {
                id: 'backing',
                type: 'select',
                label: L`Backing`,
                options: [
                    { id: 'round', name: L`Round` },
                    { id: 'triangle', name: L`Triangle` },
                ]
            },
        ];
    }

    render() {
        this.innerHTML = (
            `<ltc-button variant="icon" aria-label="${L`Delete stamp`}"
                data-click-action="deleteStamp">
                <ltc-icon name="x-lg"></ltc-icon>
            </ltc-button>
            <form-field field-id="image"></form-field>
            <section class="stamp-settings">
                <form-field field-id="name"></form-field>
                <form-field field-id="mask"></form-field>
                <form-field field-id="backing"></form-field>
            </section>
            <section class="stamp-preview" hidden>
                <small>${L`Preview`}</small>
                <img class="holo" alt="${L`Holostamped`}" title="${L`Holostamped`}" />
                <img class="flat" alt="${L`Flatstamped`}" title="${L`Flatstamped`}" />
            </section>`
        );
    }

    showPreview() {
        const art = activeGame.stamps.artFor(this.stamp);
        this.preview.hidden = !art;
        if (!art) return;
        this.holoPreview.src = art.holo;
        this.flatPreview.src = art.flat;
    }

    applyMaskBacking() {
        const { backing } = activeGame.stamps.findMask(this.stamp.mask);
        if (!backing) return;
        this.stamp.backing = backing;
        changed(this.stamp, 'backing');
    }

    async deleteStamp() {
        const confirmed = await dialog.confirm(L`Delete ${this.stamp.name}?`);
        if (!confirmed) return;
        this.emit('delete-stamp', { stamp: this.stamp });
        this.remove();
    }
}

customElements.define('cm-edit-custom-stamp', EditCustomStamp);
