import { escapeHTML } from '../../shared/htmlUtils.js';
import UpdateNotice from './UpdateNotice.js';

const L = localize('application-update-notice');

export default class ApplicationUpdateNotice extends UpdateNotice {
    version = '';
    downloaded = false;
    downloading = false;

    bind() {
        super.bind();
        this.handleEvents('click', {
            install: () => this.emit('application-update-install'),
            restart: () => this.emit('application-update-restart'),
            later: () => this.close()
        });
    }

    get title() {
        return L`Card Magician ${escapeHTML(this.version)} is available.`;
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
        return this.renderAction(action, label);
    }
}

customElements.define('cm-application-update-notice', ApplicationUpdateNotice);
