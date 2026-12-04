import './editCustomStamp.css';

const L = localize('edit-custom-stamp');

export default class EditCustomStamp extends window.ReactiveComponent {
    #stamp = null;

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        this.render();
        this.bind();
    }

    bind() {
        this.handleEvents('click', {
            deleteStamp: () => this.deleteStamp()
        });
        this.addEventListener('cm-field-changed', () => {
            activeGame.customStampManager.scheduleSave();
        });
    }

    set stamp(value) { this.#stamp = value; }
    get stamp() { return this.#stamp; }
    get model() { return this.#stamp; }

    get fields() {
        return [
            { id: 'name', label: L`Name` },
            { id: 'image', type: 'image', label: L`Image`, disableCrop: true },
            {
                id: 'flatImage',
                type: 'image',
                label: L`Flatstamped Image`,
                disableCrop: true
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
            `<div class="delete-item">
                <sl-icon name="x-lg" data-click-action="deleteStamp"></sl-icon>
            </div>
            <form-field field-id="name"></form-field>
            <form-field field-id="image"></form-field>
            <form-field field-id="flatImage"></form-field>
            <form-field field-id="backing"></form-field>`
        );
    }

    async deleteStamp() {
        const confirmed = await dialog.confirm(L`Delete ${this.stamp.name}?`);
        if (!confirmed) return;
        this.emit('delete-stamp', { stamp: this.stamp });
        this.remove();
    }
}

customElements.define('cm-edit-custom-stamp', EditCustomStamp);
