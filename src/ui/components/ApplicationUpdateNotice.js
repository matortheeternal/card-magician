import { escapeHTML } from '../../shared/htmlUtils.js';
import ReactiveComponent from './ReactiveComponent.js';

const L = localize('application-update-notice');

export default class ApplicationUpdateNotice extends ReactiveComponent {
    version = '';
    downloaded = false;
    downloading = false;

    connectedCallback() {
        this.render();
        this.bind();
    }

    get alert() {
        return this.querySelector('sl-alert');
    }

    bind() {
        this.handleEvents('click', {
            install: () => this.emit('application-update-install'),
            restart: () => this.emit('application-update-restart'),
            later: () => this.alert.hide()
        });
        this.on('sl-after-hide', event => {
            if (event.target === this.alert) this.remove();
        });
    }

    get message() {
        if (this.downloading) return L`Downloading the update…`;
        if (this.downloaded) return L`Restart Card Magician to install the update.`;
        return L`Download the update now or install it later.`;
    }

    renderPrimaryAction() {
        if (this.downloading) return '';
        const action = this.downloaded ? 'restart' : 'install';
        const label = this.downloaded ? L`Restart to update` : L`Install`;
        return `<sl-button size="small" variant="primary"
            data-click-action="${action}">${label}</sl-button>`;
    }

    render() {
        const title = L`Card Magician ${escapeHTML(this.version)} is available.`;
        if (!this.alert)
            this.innerHTML = '<sl-alert variant="primary" closable open></sl-alert>';
        this.alert.innerHTML = (
            `<sl-icon slot="icon" name="download"></sl-icon>
            <strong>${title}</strong>
            <p>${this.message}</p>
            <footer>
                ${this.renderPrimaryAction()}
                <sl-button size="small" data-click-action="later">${L`Later`}</sl-button>
            </footer>`
        );
    }
}

customElements.define('cm-application-update-notice', ApplicationUpdateNotice);
