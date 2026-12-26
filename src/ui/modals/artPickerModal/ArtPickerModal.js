import Modal from '../Modal.js';
import { registerModal } from '../modalManager.js';
import '../../components/artBrowser/ArtBrowser.js';

const L = localize('art-picker-modal');

export default class ArtPickerModal extends Modal {
    static id = 'cm-art-picker-modal';
    capturesHotkeys = true;
    title = L`Choose art`;

    get browser() { return this.querySelector('cm-art-browser'); }
    get chooseButton() { return this.querySelector('[data-click-action="choose"]'); }
    get chosenAsset() {
        const { selection } = this.browser;
        return selection.length === 1 ? selection[0] : null;
    }

    get onClickHandlers() {
        return {
            ...super.onClickHandlers,
            browseFiles: () => this.browseFiles(),
            choose: () => this.choose(this.chosenAsset)
        };
    }

    connectedCallback() {
        super.connectedCallback();
        this.setAttribute('role', 'dialog');
        this.setAttribute('aria-modal', 'true');
        this.setAttribute('aria-label', this.title);
        this.browser.activate();
        this.updateChooseState();
    }

    bind() {
        super.bind();
        this.on('cm-art-selection-change', () => this.updateChooseState());
        this.on('cm-art-browser-refresh', () => this.updateChooseState());
        this.on('cm-art-open', ({ detail }) => this.choose(detail.asset));
    }

    updateChooseState() {
        this.chooseButton.disabled = !this.chosenAsset;
    }

    choose(asset) {
        if (!asset) return;
        this.close();
        this.data.onChoose(asset);
    }

    browseFiles() {
        this.close();
        this.data.onBrowseFiles();
    }

    renderBody() {
        return '<cm-art-browser></cm-art-browser>';
    }

    renderActions() {
        return `
            <ltc-button data-click-action="browseFiles">
                <ltc-icon data-slot="prefix" name="folder2-open"></ltc-icon>
                ${L`Browse files…`}
            </ltc-button>
            <ltc-button data-click-action="close">${L`Cancel`}</ltc-button>
            <ltc-button data-click-action="choose" color="primary">
                ${L`Use image`}
            </ltc-button>`;
    }
}

registerModal(ArtPickerModal);
