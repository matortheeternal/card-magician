import ReactiveComponent from './ReactiveComponent.js';

const L = localize('update-notice');

export default class UpdateNotice extends ReactiveComponent {
    connectedCallback() {
        this.render();
        this.bind();
    }

    get startup() {
        return this.parentElement?.classList.contains('startup-updates');
    }

    get alert() {
        return this.querySelector('ltc-alert');
    }

    get view() {
        return this.querySelector('section');
    }

    bind() {
        this.on('ltc-after-hide', event => {
            if (event.target === this.alert) this.dismiss();
        });
    }

    close() {
        if (this.alert) return this.alert.hide();
        this.dismiss();
    }

    dismiss() {
        this.remove();
    }

    render() {
        const size = this.startup ? 'medium' : 'small';
        const body = (
            `${this.renderTitle()}
            <p role="status">${this.message}</p>
            <footer>
                ${this.renderPrimaryAction()}
                <ltc-button size="${size}"
                    data-click-action="later">${L`Later`}</ltc-button>
            </footer>`
        );
        if (this.startup) {
            const view = this.renderView();
            view.innerHTML = (
                `<ltc-icon name="download" aria-hidden="true"></ltc-icon>
                ${body}`
            );
            return;
        }
        const alert = this.renderAlert();
        const alertBody = alert.querySelector(':scope > [data-slot="body"]');
        if (alertBody) {
            alertBody.innerHTML = body;
            return;
        }
        alert.innerHTML = (
            `<ltc-icon data-slot="icon" name="download" aria-hidden="true"></ltc-icon>
            ${body}`
        );
    }

    renderView() {
        if (!this.view)
            this.innerHTML = `<section aria-labelledby="${this.titleId}"></section>`;
        return this.view;
    }

    renderAlert() {
        if (!this.alert)
            this.innerHTML = '<ltc-alert color="primary" closable open></ltc-alert>';
        return this.alert;
    }

    get titleId() {
        return `${this.localName}-title`;
    }

    renderTitle() {
        if (this.startup)
            return `<h1 id="${this.titleId}">${this.title}</h1>`;
        return `<strong>${this.title}</strong>`;
    }

    renderAction(action, label) {
        const size = this.startup ? 'medium' : 'small';
        return `<ltc-button size="${size}" color="primary"
            data-click-action="${action}">${label}</ltc-button>`;
    }
}
