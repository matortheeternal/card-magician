import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { esc, escapeHTML } from '../../shared/htmlUtils.js';

const L = localize('settings');
const HUBS_STORAGE_KEY = 'publishingHubs';

const PROVIDERS = [{
    id: 'github',
    label: () => L`GitHub`,
    description: () => L`Used for Card Yard, EggHub, and GitHub Pages.`
}, {
    id: 'netlify',
    label: () => L`Netlify (Recommended CDN)`,
    description: () => L`Global CDN with incremental uploads and no credit card.`
}, {
    id: 'cloudflare',
    label: () => L`Cloudflare Pages`,
    description: () => L`Unlimited bandwidth CDN with a single API token setup.`
}];

export default class PublishingSettings extends CardMagicianSettings {
    static id = 'cm-publishing-settings';
    static parentId = 'cm-application-settings';
    static label = L`Publishing`;
    static groupWeight = 2;

    static hide() {
        return !platform.canPublish;
    }

    accounts = [];
    hubs = [];
    encryptionAvailable = true;

    connectedCallback() {
        super.connectedCallback();
        void this.loadState();
    }

    bind() {
        super.bind();
        this.handleEvents('click', {
            connect: target => this.connectProvider(target.dataset.provider),
            disconnect: target => this.disconnectProvider(target.dataset.provider),
            openCloudflareToken: () => this.openCloudflareTokenPage(),
            createCardYard: () => this.createCardYard()
        });
    }

    async loadState() {
        this.encryptionAvailable = await platform.isCredentialEncryptionAvailable();
        this.accounts = await platform.listConnectedAccounts();
        const storedHubs = await platform.getStoredData(HUBS_STORAGE_KEY);
        this.hubs = Array.isArray(storedHubs) ? storedHubs : [];
        this.render();
    }

    accountFor(providerId) {
        return this.accounts.find(account => account.provider === providerId) || null;
    }

    async openCloudflareTokenPage() {
        const url = await platform.getCloudflareTokenUrl();
        await platform.openUrl(url);
    }

    async connectProvider(providerId) {
        if (!this.encryptionAvailable) {
            await dialog.alert(
                L`System credential encryption is unavailable on this machine.`
            );
            return;
        }
        const token = await dialog.prompt(L`Paste your ${providerId} access token`);
        if (!token) return;
        try {
            const account = await platform.connectAccountWithToken(providerId, token);
            toast.success(L`Connected ${account.displayName || account.username}.`);
            await this.loadState();
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    async disconnectProvider(providerId) {
        await platform.disconnectAccount(providerId);
        toast.info(L`Account disconnected.`);
        await this.loadState();
    }

    async createCardYard() {
        if (!this.accountFor('github')) {
            await dialog.alert(L`Connect your GitHub account first.`);
            return;
        }
        const repoName = await dialog.prompt(
            L`Repository name for your new Card Yard`,
            { defaultValue: 'card-yard' }
        );
        if (!repoName) return;
        const title = await dialog.prompt(L`Site title`, {
            defaultValue: 'My Card Yard'
        });
        if (title === null) return;
        try {
            const created = await platform.createCardYard({ name: repoName, title });
            this.hubs.push({ type: 'card-yard', ...created });
            await platform.storeData(HUBS_STORAGE_KEY, this.hubs);
            toast.success(L`Card Yard created at ${created.siteUrl}`);
            this.render();
        } catch (error) {
            await dialog.alert(error.message);
        }
    }

    renderProviderActions(providerId, account) {
        const pid = esc(providerId);
        if (account) {
            return `<ltc-button size="small" variant="outline" color="danger"
                data-click-action="disconnect" data-provider="${pid}">
                ${L`Disconnect`}
            </ltc-button>`;
        }
        const extra = providerId === 'cloudflare'
            ? `<ltc-button size="small" variant="outline"
                data-click-action="openCloudflareToken">
                ${L`Create Token`}
            </ltc-button>`
            : '';
        return `${extra}<ltc-button size="small" color="primary"
            data-click-action="connect" data-provider="${pid}">
            ${L`Connect`}
        </ltc-button>`;
    }

    renderProviderRow(provider) {
        const account = this.accountFor(provider.id);
        const statusText = account
            ? L`Connected as ${account.displayName || account.username}`
            : provider.description();
        const actions = this.renderProviderActions(provider.id, account);
        return `<div style="display:flex;justify-content:space-between;
            align-items:center;gap:1rem;padding:0.5rem 0;
            border-bottom:1px solid var(--ltc-color-neutral-200)">
            <div>
                <strong>${escapeHTML(provider.label())}</strong>
                <div><small class="text-muted">${escapeHTML(statusText)}</small></div>
            </div>
            <div style="display:flex;gap:0.5rem">${actions}</div>
        </div>`;
    }

    renderHubs() {
        const list = this.hubs.map(hub => {
            const name = `${escapeHTML(hub.owner)}/${escapeHTML(hub.repo)}`;
            return `<li><strong>${name}</strong> — ${escapeHTML(hub.siteUrl)}</li>`;
        }).join('');
        const hint = L`Create a Card Yard GitHub Pages site from the template.`;
        return `<section class="settings-section">
            <h3>${L`Card Yard Hubs`}</h3>
            <p class="text-muted">${hint}</p>
            <ltc-button size="small" variant="outline" color="success"
                data-click-action="createCardYard">
                ${L`Create New Card Yard`}
            </ltc-button>
            ${list ? `<ul>${list}</ul>` : ''}
        </section>`;
    }

    render() {
        const warningText = L`Credential encryption is unavailable; `
            + L`tokens cannot be saved.`;
        const warning = this.encryptionAvailable
            ? ''
            : `<p class="text-muted">${warningText}</p>`;
        const rows = PROVIDERS.map(provider => this.renderProviderRow(provider)).join('');
        this.innerHTML = (
            `<section class="settings-section">
                <h3>${L`Connected Accounts`}</h3>
                ${warning}
                ${rows}
            </section>
            ${this.renderHubs()}`
        );
    }
}

registerSettings(PublishingSettings);
