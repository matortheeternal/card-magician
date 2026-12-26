import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { escapeHTML } from '../../shared/htmlUtils.js';

const L = localize('settings');
const VC_SETTINGS_KEY = 'versionControlSettings';

export default class VersionControlSettings extends CardMagicianSettings {
    static id = 'cm-version-control-settings';
    static parentId = 'cm-application-settings';
    static label = L`Version Control`;
    static groupWeight = 10;

    static hide() {
        return !platform.canUseVersionControl;
    }

    settings = {
        authorName: '',
        authorEmail: '',
        terminalPath: '',
        ignoreDistByDefault: true
    };
    gitInfo = {
        available: false,
        version: '',
        installUrl: 'https://git-scm.com/downloads'
    };

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        super.connectedCallback();
        void this.loadState();
    }

    get model() {
        return this.settings;
    }

    get fields() {
        return [{
            id: 'authorName',
            label: L`Author Name`,
            type: 'input',
            hint: L`Name recorded on saved checkpoints.`
        }, {
            id: 'authorEmail',
            label: L`Author Email`,
            type: 'input',
            hint: L`Email recorded on saved checkpoints.`
        }, {
            id: 'terminalPath',
            label: L`Terminal Executable (Optional)`,
            type: 'input',
            hint: L`Leave blank to use the system default terminal.`
        }, {
            id: 'ignoreDistByDefault',
            label: L`Exclude exported dist/ folder from Git by default`,
            type: 'checkbox',
            hint: L`Recommended when publishing images to Netlify or Cloudflare Pages.`
        }];
    }

    bind() {
        super.bind();
        this.handleEvents('click', {
            installGit: () => platform.openUrl(this.gitInfo.installUrl),
            recheckGit: () => this.refreshGitStatus()
        });
        this.on('cm-field-changed', () => {
            void this.saveSettings();
        });
    }

    async loadState() {
        const stored = await platform.getStoredData(VC_SETTINGS_KEY);
        if (stored && typeof stored === 'object')
            Object.assign(this.settings, stored);
        await this.refreshGitStatus();
    }

    async refreshGitStatus() {
        this.gitInfo = await platform.gitCheckAvailable();
        this.render();
    }

    async saveSettings() {
        await platform.storeData(VC_SETTINGS_KEY, { ...this.settings });
    }

    renderGitStatus() {
        if (this.gitInfo.available) {
            return `<section class="settings-section">
                <h3>${L`Git Engine`}</h3>
                <p class="text-muted">
                    ${L`Detected`}: <strong>${escapeHTML(this.gitInfo.version)}</strong>
                </p>
            </section>`;
        }
        return `<section class="settings-section">
            <h3>${L`Git Engine`}</h3>
            <p class="text-muted">${L`Git is required for version control features.`}</p>
            <div style="display:flex;gap:0.5rem">
                <ltc-button color="primary" size="small" data-click-action="installGit">
                    ${L`Install Git`}
                </ltc-button>
                <ltc-button size="small" variant="outline" data-click-action="recheckGit">
                    ${L`Check Again`}
                </ltc-button>
            </div>
        </section>`;
    }

    render() {
        this.innerHTML = (
            `${this.renderGitStatus()}
            <section class="settings-section">
                <h3>${L`Defaults`}</h3>
                <form-field field-id="authorName"></form-field>
                <form-field field-id="authorEmail"></form-field>
                <form-field field-id="terminalPath"></form-field>
                <form-field field-id="ignoreDistByDefault"></form-field>
            </section>`
        );
    }
}

registerSettings(VersionControlSettings);
