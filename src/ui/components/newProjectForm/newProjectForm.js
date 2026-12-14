import { escapeHTML } from '../../../shared/htmlUtils.js';
import {
    listLibrarySkeletons
} from '../../../domain/projects/skeleton/skeletonLibrary.js';

const L = localize('new-project-form');

export default class NewProjectForm extends ReactiveComponent {
    #skeletons = [];

    connectedCallback() {
        this.render();
        this.bind();
        void this.locationFields.focusName();
        void this.loadSkeletons();
    }

    get gameSelect() {
        return this.querySelector('cm-game-select');
    }

    get locationFields() {
        return this.querySelector('cm-project-location-fields');
    }

    get skeletonSelect() {
        return this.querySelector('.skeleton-select');
    }

    get selectedSkeletonPath() {
        const value = this.skeletonSelect?.value;
        if (!value) return null;
        return this.#skeletons[Number(value)]?.filePath ?? null;
    }

    get createButton() {
        return this.querySelector('[data-click-action="create"]');
    }

    get canCreate() {
        return Boolean(this.gameSelect.selectedGameId && this.locationFields.isComplete);
    }

    bind() {
        this.handleEvents('click', {
            cancel: () => this.emit('cm-new-project-cancel'),
            create: () => this.create()
        });
        this.on('cm-game-select-change', () => {
            this.update();
            void this.loadSkeletons();
        });
        this.on('cm-project-location-change', () => this.update());
        this.on('cm-project-location-submit', () => this.create());
    }

    async loadSkeletons() {
        const gameId = this.gameSelect.selectedGameId;
        this.#skeletons = await listLibrarySkeletons(gameId);
        const select = this.skeletonSelect;
        if (!select) return;
        select.hidden = !this.#skeletons.length;
        select.value = '';
        select.innerHTML = this.#skeletons.map((entry, index) => {
            const label = `${escapeHTML(entry.name)} (${entry.count})`;
            return `<sl-option value="${index}">${label}</sl-option>`;
        }).join('');
    }

    create() {
        if (!this.canCreate) return;
        this.emit('cm-new-project-create', {
            gameId: this.gameSelect.selectedGameId,
            skeletonPath: this.selectedSkeletonPath,
            ...this.locationFields.location
        });
    }

    update() {
        this.createButton.disabled = !this.canCreate;
    }

    render() {
        this.innerHTML = (
            `<header><h2>${L`New project`}</h2></header>
            <cm-game-select></cm-game-select>
            <cm-project-location-fields></cm-project-location-fields>
            <sl-select
                class="skeleton-select"
                label="${L`Set skeleton`}"
                placeholder="${L`None`}"
                clearable
                hoist
                hidden
            ></sl-select>
            <footer>
                <ltc-button data-click-action="cancel">${L`Back`}</ltc-button>
                <ltc-button color="primary" data-click-action="create" disabled>
                    ${L`Create`}
                </ltc-button>
            </footer>`
        );
    }
}

customElements.define('cm-new-project-form', NewProjectForm);
