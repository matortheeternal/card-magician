import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { esc } from '../../shared/htmlUtils.js';
import '../systems/toastSystem.js';
import {
    remoteDesignFields, tailscalePathSearchField
} from './remoteDesign/remoteDesignFields.js';
import './remoteDesign/RemotePairingCard.js';

const L = localize('remote-design');
const TAILSCALE_DOWNLOAD_URL = 'https://tailscale.com/download';
const TAILSCALE_SERVE_URL_PATTERN = /https:\/\/login\.tailscale\.com\/f\/serve\S*/;

export default class RemoteDesignSettings extends CardMagicianSettings {
    static id = 'cm-remote-design-settings';
    static parentId = 'cm-application-settings';
    static label = L`Remote Design`;
    static groupWeight = 140;

    #status = null;
    #busy = false;

    static hide() {
        return !platform.canHostRemoteServer;
    }

    static search(query) {
        return [...remoteDesignFields, tailscalePathSearchField]
            .filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return remoteDesignFields;
    }

    get statusBadge() {
        return this.querySelector('.server-status-badge');
    }

    get serverUrlText() {
        return this.querySelector('.server-url');
    }

    get startButton() {
        return this.querySelector('[data-click-action="start"]');
    }

    get stopButton() {
        return this.querySelector('[data-click-action="stop"]');
    }

    get pairingCard() {
        return this.querySelector('cm-remote-pairing-card');
    }

    get tailscalePathInput() {
        return this.querySelector('.tailscale-path');
    }

    connectedCallback() {
        void this.initialize();
    }

    async initialize() {
        try {
            this.#status = await platform.getRemoteServerStatus();
        } catch (error) {
            log('user').error('Failed to load remote server status', error);
            await dialog.alert(L`Could not load remote server status: ${error.message}`);
            return;
        }
        this.model = {
            tailscaleEnabled: this.#status.config.tailscaleEnabled
        };
        super.connectedCallback();
        this.syncStatus();
        if (this.#status.running) void this.refreshPairingCode();
    }

    bind() {
        this.on('cm-field-changed', ({ detail }) => this.saveField(detail.fieldId));
        this.on('cm-remote-pairing-refresh', () => this.refreshPairingCode());
        this.tailscalePathInput.addEventListener(
            'change', () => this.saveTailscalePath()
        );
        this.tailscalePathInput.addEventListener(
            'ltc-clear', () => this.saveTailscalePath()
        );
        this.handleEvents('click', {
            start: () => this.startServer(),
            stop: () => this.stopServer(),
            locateTailscale: () => this.locateTailscale(),
            downloadTailscale: () => platform.openUrl(TAILSCALE_DOWNLOAD_URL)
        });
    }

    setBusy(busy) {
        this.#busy = busy;
        if (this.startButton) this.startButton.loading = busy;
        if (this.stopButton) this.stopButton.loading = busy;
    }

    syncStatus() {
        const running = Boolean(this.#status?.running);
        this.statusBadge.color = running ? 'success' : 'neutral';
        const badgeBody = this.statusBadge.querySelector('[data-slot="body"]')
            ?? this.statusBadge;
        badgeBody.textContent = running ? L`Running` : L`Stopped`;
        this.serverUrlText.textContent = running
            ? L`Listening at ${this.#status.url}`
            : L`Start the server to open Card Magician from a phone or tablet.`;
        this.startButton.hidden = running;
        this.stopButton.hidden = !running;
        this.pairingCard.hidden = !running;
        if (!running) this.pairingCard.pairing = null;
    }

    async startServer() {
        if (this.#busy) return;
        this.setBusy(true);
        try {
            this.#status = await platform.startRemoteServer();
            this.syncStatus();
            await this.refreshPairingCode();
            toast.success(L`Remote design server started.`);
        } catch (error) {
            log('user').error('Failed to start remote server', error);
            await this.handleStartError(error);
        } finally {
            this.setBusy(false);
        }
    }

    async handleStartError(error) {
        const approvalUrl = error.message?.match(TAILSCALE_SERVE_URL_PATTERN)?.[0];
        if (error.code === 'TAILSCALE_SERVE_NOT_ENABLED' && approvalUrl) {
            const prompt = L([
                'Tailscale Serve is not enabled on your tailnet yet. '
                + 'Open the Tailscale page to enable it, then click Start server again.'
            ]);
            const open = await dialog.confirm(prompt, {
                title: L`Enable Tailscale Serve`,
                confirmLabel: L`Open Tailscale`
            });
            if (open) await platform.openUrl(approvalUrl);
            return;
        }
        await dialog.alert(L`Could not start remote server: ${error.message}`);
    }

    async stopServer() {
        if (this.#busy) return;
        this.setBusy(true);
        try {
            this.#status = await platform.stopRemoteServer();
            this.syncStatus();
            toast.info(L`Remote design server stopped.`);
        } catch (error) {
            log('user').error('Failed to stop remote server', error);
            await dialog.alert(L`Could not stop remote server: ${error.message}`);
        } finally {
            this.setBusy(false);
        }
    }

    async refreshPairingCode() {
        if (!this.#status?.running) return;
        this.pairingCard.busy = true;
        try {
            this.pairingCard.pairing = await platform.createRemotePairingCode();
        } catch (error) {
            log('user').error('Failed to create pairing code', error);
            await dialog.alert(L`Could not generate a pairing code: ${error.message}`);
        } finally {
            this.pairingCard.busy = false;
        }
    }

    async persistConfig(changes) {
        try {
            const config = await platform.updateRemoteServerConfig(changes);
            this.#status = { ...this.#status, config };
            if (this.#status.running)
                toast.info(L`Restart the server to apply configuration changes.`);
        } catch (error) {
            log('user').error('Failed to save remote server settings', error);
            await dialog.alert(L`Could not save settings: ${error.message}`);
        }
    }

    saveField(fieldId) {
        return this.persistConfig({ [fieldId]: this.model[fieldId] });
    }

    saveTailscalePath() {
        return this.persistConfig({
            tailscalePath: this.tailscalePathInput.value.trim()
        });
    }

    async locateTailscale() {
        const filename = await platform.openSingleFileDialog(L`Locate Tailscale`);
        if (!filename) return;
        this.tailscalePathInput.value = filename;
        await this.saveTailscalePath();
    }

    render() {
        this.innerHTML = (
            `<section class="server-host">
                <header>
                    <h3>${L`Server Host`}</h3>
                    <ltc-badge class="server-status-badge" color="neutral">
                        ${L`Stopped`}
                    </ltc-badge>
                </header>
                <p class="server-url text-muted"></p>
                <div class="server-actions">
                    <ltc-button color="primary" data-click-action="start">
                        <ltc-icon data-slot="prefix" name="play-fill"></ltc-icon>
                        ${L`Start server`}
                    </ltc-button>
                    <ltc-button color="danger" variant="outline"
                        data-click-action="stop" hidden>
                        <ltc-icon data-slot="prefix" name="stop-fill"></ltc-icon>
                        ${L`Stop server`}
                    </ltc-button>
                </div>
                <cm-remote-pairing-card hidden></cm-remote-pairing-card>
            </section>
            <section class="tailscale-settings">
                <h3>${L`Tailscale`}</h3>
                <form>
                    <form-field field-id="tailscaleEnabled"></form-field>
                </form>
                <ltc-input class="tailscale-path" clearable
                    label="${esc(L`Tailscale Path`)}"
                    value="${esc(this.#status?.config.tailscalePath ?? '')}">
                </ltc-input>
                <p class="tailscale-actions">
                    <ltc-button data-click-action="downloadTailscale">
                        <ltc-icon data-slot="prefix" name="download"></ltc-icon>
                        ${L`Download Tailscale`}
                    </ltc-button>
                    <ltc-button data-click-action="locateTailscale">
                        <ltc-icon data-slot="prefix" name="folder2-open"></ltc-icon>
                        ${L`Locate Tailscale`}
                    </ltc-button>
                </p>
            </section>`
        );
    }
}

registerSettings(RemoteDesignSettings);
