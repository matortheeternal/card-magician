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
        return this.querySelector('sl-alert');
    }

    get view() {
        return this.querySelector('section');
    }

    bind() {
        this.on('sl-after-hide', event => {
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
        const surface = this.startup ? this.renderView() : this.renderAlert();
        const size = this.startup ? 'medium' : 'small';
        surface.innerHTML = (
            `<sl-icon slot="icon" name="download" aria-hidden="true"></sl-icon>
            ${this.renderTitle()}
            <p role="status">${this.message}</p>
            <footer>
                ${this.renderPrimaryAction()}
                <sl-button size="${size}"
                    data-click-action="later">${L`Later`}</sl-button>
            </footer>`
        );
    }

    renderView() {
        if (!this.view)
            this.innerHTML = `<section aria-labelledby="${this.titleId}"></section>`;
        return this.view;
    }

    renderAlert() {
        if (!this.alert)
            this.innerHTML = '<sl-alert variant="primary" closable open></sl-alert>';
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
        return `<sl-button size="${size}" variant="primary"
            data-click-action="${action}">${label}</sl-button>`;
    }
}
