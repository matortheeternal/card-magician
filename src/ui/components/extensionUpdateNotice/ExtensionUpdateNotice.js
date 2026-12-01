import ReactiveComponent from '../ReactiveComponent.js';

const L = localize('extension-update-notice');

function noticeMessage(count) {
    return count === 1
        ? L`1 extension update is available.`
        : L`${count} extension updates are available.`;
}

export default class ExtensionUpdateNotice extends ReactiveComponent {
    count = 0;

    connectedCallback() {
        this.render();
        this.bind();
    }

    get alert() {
        return this.querySelector('sl-alert');
    }

    bind() {
        this.handleEvents('click', {
            review: () => this.review(),
            later: () => this.alert.hide()
        });
        this.on('sl-after-hide', event => {
            if (event.target !== this.alert) return;
            this.emit('extension-update-notice-dismissed');
            this.remove();
        });
    }

    review() {
        this.emit('extension-updates-review-requested');
        return this.alert.hide();
    }

    render() {
        this.innerHTML = (
            `<sl-alert variant="primary" closable open>
                <sl-icon slot="icon" name="download"></sl-icon>
                <strong>${noticeMessage(this.count)}</strong>
                <p>${L`Review the updates to install them all at once.`}</p>
                <footer>
                    <sl-button size="small" variant="primary"
                        data-click-action="review">${L`Review`}</sl-button>
                    <sl-button size="small" data-click-action="later">
                        ${L`Later`}
                    </sl-button>
                </footer>
            </sl-alert>`
        );
    }
}

customElements.define('cm-extension-update-notice', ExtensionUpdateNotice);
