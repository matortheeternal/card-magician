import { registerModal } from '../modalManager.js';
import { chooseProjectFile } from '../../../domain/projects/projectManager.js';

const L = localize('choose-project-modal');

export default class ChooseProjectModal extends Modal {
    static id = 'cm-choose-project-modal';

    connectedCallback() {
        this.title = this.data.title ?? L`Choose project`;
        super.connectedCallback();
    }

    get pathInput() {
        return this.querySelector('ltc-input');
    }

    get confirmButton() {
        return this.querySelector('[data-click-action="confirm"]');
    }

    get filePath() {
        return this.pathInput.value.trim();
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            browse: () => this.browse(),
            confirm: () => this.confirm()
        };
    }

    bind() {
        super.bind();
        this.on('input', () => this.update());
        this.on('keydown', event => this.onKeyDown(event));
    }

    onKeyDown(event) {
        if (event.key !== 'Enter' || event.isComposing) return;
        event.preventDefault();
        void this.confirm();
    }

    update() {
        this.confirmButton.disabled = !this.filePath;
    }

    async browse() {
        const filePath = await chooseProjectFile();
        if (!filePath) return;
        this.pathInput.value = filePath;
        this.update();
    }

    async confirm() {
        const { filePath } = this;
        if (!filePath) return;
        this.close();
        await this.data.callback(filePath);
    }

    renderBody() {
        return (
            `<ltc-input label="${L`Project file`}">
                <ltc-button variant="icon" data-slot="suffix"
                    aria-label="${L`Browse`}" data-click-action="browse">
                    <ltc-icon name="folder2-open"></ltc-icon>
                </ltc-button>
            </ltc-input>`
        );
    }

    renderActions() {
        const confirmLabel = this.data.confirmLabel ?? L`Choose`;
        return (
            `<ltc-button color="primary" data-click-action="confirm" disabled>
                ${confirmLabel}
            </ltc-button>
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>`
        );
    }
}

registerModal(ChooseProjectModal);
