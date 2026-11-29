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
        return this.querySelector('sl-input');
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
        this.on('sl-input', () => this.update());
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
            `<sl-input label="${L`Project file`}">
                <sl-icon-button slot="suffix" name="folder2-open"
                    label="${L`Browse`}" data-click-action="browse">
                </sl-icon-button>
            </sl-input>`
        );
    }

    renderActions() {
        const confirmLabel = this.data.confirmLabel ?? L`Choose`;
        return (
            `<sl-button variant="primary" data-click-action="confirm" disabled>
                ${confirmLabel}
            </sl-button>
            <sl-button data-click-action="close">${L`Cancel`}</sl-button>`
        );
    }
}

registerModal(ChooseProjectModal);
