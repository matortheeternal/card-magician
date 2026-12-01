import UpdateNotice from '../UpdateNotice.js';

const L = localize('extension-update-notice');

function noticeMessage(count) {
    return count === 1
        ? L`1 extension update is available.`
        : L`${count} extension updates are available.`;
}

export default class ExtensionUpdateNotice extends UpdateNotice {
    count = 0;

    bind() {
        super.bind();
        this.handleEvents('click', {
            review: () => this.review(),
            later: () => this.close()
        });
    }

    dismiss() {
        this.emit('extension-update-notice-dismissed');
        super.dismiss();
    }

    review() {
        this.emit('extension-updates-review-requested');
        return this.close();
    }

    get title() {
        return noticeMessage(this.count);
    }

    get message() {
        return L`Review the updates to install them all at once.`;
    }

    renderPrimaryAction() {
        return this.renderAction('review', L`Review`);
    }
}

customElements.define('cm-extension-update-notice', ExtensionUpdateNotice);
