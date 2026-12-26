import { generate } from 'lean-qr';
import ReactiveComponent from '../../components/ReactiveComponent.js';
import { esc } from '../../../shared/htmlUtils.js';
import '../../systems/toastSystem.js';

const L = localize('remote-design');

export default class RemotePairingCard extends ReactiveComponent {
    #pairing = null;
    #busy = false;

    connectedCallback() {
        this.render();
        this.bind();
    }

    get pairing() {
        return this.#pairing;
    }

    set pairing(value) {
        this.#pairing = value;
        this.render();
    }

    get busy() {
        return this.#busy;
    }

    set busy(value) {
        this.#busy = Boolean(value);
        if (this.refreshButton) this.refreshButton.loading = this.#busy;
    }

    get refreshButton() {
        return this.querySelector('[data-click-action="refresh"]');
    }

    bind() {
        this.handleEvents('click', {
            copy: () => this.copyUrl(),
            refresh: () => this.emit('cm-remote-pairing-refresh')
        });
    }

    async copyUrl() {
        if (!this.#pairing?.url) return;
        try {
            await navigator.clipboard.writeText(this.#pairing.url);
            toast.success(L`Pairing link copied.`);
        } catch (error) {
            log('user').error('Failed to copy pairing link', error);
            await dialog.alert(L`Could not copy the pairing link.`);
        }
    }

    render() {
        if (!this.#pairing) {
            this.innerHTML = '';
            return;
        }
        const { url } = this.#pairing;
        const instructions = L([
            'Open your phone camera or browser to pair this device. '
            + 'Each QR code is single-use and expires after 10 minutes.'
        ]);
        this.innerHTML = (
            `<div class="qr-frame">
                <canvas class="pairing-qr" role="img"
                    aria-label="${esc(L`Scan to connect to Card Magician`)}"
                    data-value="${esc(url)}">
                </canvas>
            </div>
            <div class="pairing-details">
                <strong>${L`Scan from your phone`}</strong>
                <p class="text-muted">${instructions}</p>
                <ltc-input readonly size="small"
                    label="${esc(L`Pairing link`)}"
                    value="${esc(url)}">
                </ltc-input>
                <div class="pairing-actions">
                    <ltc-button size="small" data-click-action="copy">
                        <ltc-icon data-slot="prefix" name="clipboard"></ltc-icon>
                        ${L`Copy link`}
                    </ltc-button>
                    <ltc-button size="small" data-click-action="refresh"
                        ${this.#busy ? 'loading' : ''}>
                        <ltc-icon data-slot="prefix" name="arrow-clockwise"></ltc-icon>
                        ${L`New QR code`}
                    </ltc-button>
                </div>
            </div>`
        );
        const canvas = this.querySelector('canvas.pairing-qr');
        generate(url).toCanvas(canvas, {
            on: [0, 0, 0, 255],
            off: [255, 255, 255, 255],
            pad: 0
        });
    }
}

customElements.define('cm-remote-pairing-card', RemotePairingCard);
