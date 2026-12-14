import { registerModal } from '../modalManager.js';
import {
    reserveNewProjectLocation
} from '../../../domain/projects/newProjectLocation.js';
import { escapeHTML } from '../../../shared/htmlUtils.js';
import {
    listLibrarySkeletons
} from '../../../domain/projects/skeleton/skeletonLibrary.js';

const L = localize('new-project-modal');

export default class NewProjectModal extends Modal {
    static id = 'cm-new-project-modal';
    #skeletons = [];

    connectedCallback() {
        this.title = this.data.title ?? L`New project`;
        super.connectedCallback();
        this.locationFields.projectName = this.data.name ?? '';
        void this.locationFields.focusName();
        void this.loadSkeletons();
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

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            create: () => this.create()
        };
    }

    bind() {
        super.bind();
        this.on('cm-project-location-change', () => this.update());
        this.on('cm-project-location-submit', () => this.create());
    }

    async loadSkeletons() {
        this.#skeletons = await listLibrarySkeletons(window.activeGame?.id);
        const select = this.skeletonSelect;
        if (!select) return;
        select.hidden = !this.#skeletons.length;
        select.value = '';
        select.innerHTML = this.#skeletons.map((entry, index) => {
            const label = `${escapeHTML(entry.name)} (${entry.count})`;
            return `<sl-option value="${index}">${label}</sl-option>`;
        }).join('');
    }

    update() {
        this.createButton.disabled = !this.locationFields.isComplete;
    }

    async create() {
        if (!this.locationFields.isComplete) return;
        const filePath = await reserveNewProjectLocation(this.locationFields.location);
        if (!filePath) return;
        const skeletonPath = this.selectedSkeletonPath;
        this.close();
        await this.data.callback(filePath, { skeletonPath });
    }

    renderBody() {
        return (
            `<cm-project-location-fields></cm-project-location-fields>
            <sl-select
                class="skeleton-select"
                label="${L`Set skeleton`}"
                placeholder="${L`None`}"
                clearable
                hoist
                hidden
            ></sl-select>`
        );
    }

    renderActions() {
        const confirmLabel = this.data.confirmLabel ?? L`Create`;
        return (
            `<ltc-button color="primary" data-click-action="create" disabled>
                ${confirmLabel}
            </ltc-button>
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>`
        );
    }
}

registerModal(NewProjectModal);
