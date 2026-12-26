import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { resolvePublicUrls } from '../../domain/publishing/publicUrls.js';
import { escapeHTML } from '../../shared/htmlUtils.js';

const L = localize('settings');

const HOST_MAP = {
    assetHostType: 'type',
    netlifySiteName: 'siteName',
    cfProjectName: 'projectName',
    ghOwner: 'owner',
    ghRepo: 'repo',
    ghSubpath: 'subpath',
    customBaseUrl: 'baseUrl'
};

const HUB_MAP = {
    hubType: 'type',
    hubOwner: 'owner',
    hubRepo: 'repo',
    eggHubLocalPath: 'localRepoPath'
};

const HOST_DEFAULTS = {
    type: 'none',
    siteName: '',
    projectName: '',
    owner: '',
    repo: '',
    subpath: 'dist',
    baseUrl: ''
};

const HUB_DEFAULTS = {
    type: 'none',
    owner: '',
    repo: '',
    localRepoPath: ''
};

function ensurePublishingConfig(project) {
    project.publishing ??= {
        assetHost: { type: 'netlify', siteName: '' },
        hubTarget: { type: 'none' }
    };
    project.publishing.assetHost ??= { type: 'none' };
    project.publishing.hubTarget ??= { type: 'none' };
    return project.publishing;
}

function mapFields(source, defaults, fieldMap) {
    const out = {};
    for (const [fieldId, key] of Object.entries(fieldMap))
        out[fieldId] = source[key] ?? defaults[key];
    return out;
}

export default class ProjectPublishingSettings extends CardMagicianSettings {
    static id = 'cm-project-publishing';
    static parentId = 'cm-project-settings';
    static label = L`Publishing`;
    static groupWeight = 175;

    static hide() {
        return !platform.canPublish;
    }

    connectedCallback() {
        this.setAttribute('data-form-provider', '');
        super.connectedCallback();
    }

    get publishing() {
        return ensurePublishingConfig(activeProject);
    }

    get model() {
        const { assetHost, hubTarget } = this.publishing;
        return {
            ...mapFields(assetHost, HOST_DEFAULTS, HOST_MAP),
            ...mapFields(hubTarget, HUB_DEFAULTS, HUB_MAP)
        };
    }

    get fields() {
        return [{
            id: 'assetHostType',
            label: L`Asset Host`,
            type: 'select',
            options: [
                { id: 'netlify', name: L`Netlify (Recommended)` },
                { id: 'cloudflare-pages', name: L`Cloudflare Pages` },
                { id: 'github-pages', name: L`GitHub Pages` },
                { id: 'custom-url', name: L`Custom URL` },
                { id: 'none', name: L`None` }
            ]
        }, {
            id: 'netlifySiteName',
            label: L`Netlify Site Name`,
            type: 'input',
            hint: L`Published to https://<name>.netlify.app`
        }, {
            id: 'cfProjectName',
            label: L`Cloudflare Pages Project Name`,
            type: 'input',
            hint: L`Published to https://<name>.pages.dev`
        }, {
            id: 'ghOwner',
            label: L`GitHub Owner`,
            type: 'input'
        }, {
            id: 'ghRepo',
            label: L`GitHub Repository`,
            type: 'input'
        }, {
            id: 'ghSubpath',
            label: L`Dist Subpath`,
            type: 'input'
        }, {
            id: 'customBaseUrl',
            label: L`Base URL`,
            type: 'input'
        }, {
            id: 'hubType',
            label: L`Showcase Hub`,
            type: 'select',
            options: [
                { id: 'none', name: L`None (Assets Only)` },
                { id: 'card-yard-distributed', name: L`Card Yard (Distributed)` },
                { id: 'card-yard-monorepo', name: L`Card Yard (Monorepo)` },
                { id: 'egghub', name: L`EggHub` }
            ]
        }, {
            id: 'hubOwner',
            label: L`Hub GitHub Owner`,
            type: 'input'
        }, {
            id: 'hubRepo',
            label: L`Hub GitHub Repository`,
            type: 'input'
        }, {
            id: 'eggHubLocalPath',
            label: L`Local EggHub Repo Folder`,
            type: 'input'
        }];
    }

    bind() {
        super.bind();
        this.on('cm-field-changed', event => this.applyFieldChange(event.detail));
    }

    applyFieldChange({ fieldId, value }) {
        const { assetHost, hubTarget } = this.publishing;
        if (HOST_MAP[fieldId]) assetHost[HOST_MAP[fieldId]] = value;
        if (HUB_MAP[fieldId]) hubTarget[HUB_MAP[fieldId]] = value;
        changed(activeProject, 'publishing');
        this.emit('project-changed');
        this.render();
    }

    renderHostFields(type) {
        if (type === 'netlify')
            return `<form-field field-id="netlifySiteName"></form-field>`;
        if (type === 'cloudflare-pages')
            return `<form-field field-id="cfProjectName"></form-field>`;
        if (type === 'github-pages') {
            return `<form-field field-id="ghOwner"></form-field>
                <form-field field-id="ghRepo"></form-field>
                <form-field field-id="ghSubpath"></form-field>`;
        }
        if (type === 'custom-url')
            return `<form-field field-id="customBaseUrl"></form-field>`;
        return '';
    }

    renderHubFields(type) {
        if (type === 'card-yard-distributed' || type === 'card-yard-monorepo') {
            return `<form-field field-id="hubOwner"></form-field>
                <form-field field-id="hubRepo"></form-field>`;
        }
        if (type === 'egghub') {
            return `<form-field field-id="hubOwner"></form-field>
                <form-field field-id="hubRepo"></form-field>
                <form-field field-id="eggHubLocalPath"></form-field>`;
        }
        return '';
    }

    renderUrlPreview() {
        const urls = resolvePublicUrls(this.publishing, activeProject);
        if (!urls) return '';
        const hint = L`Exporters automatically use these URLs unless overridden.`;
        return `<section class="settings-section">
            <h3>${L`Resolved Exporter URLs`}</h3>
            <p class="text-muted">${hint}</p>
            <ul>
                <li><strong>${L`Dist`}:</strong> ${escapeHTML(urls.dist)}</li>
                <li><strong>${L`Images`}:</strong> ${escapeHTML(urls.images)}</li>
                <li><strong>${L`TTS`}:</strong> ${escapeHTML(urls.tts)}</li>
            </ul>
        </section>`;
    }

    render() {
        const hostType = this.publishing.assetHost.type || 'none';
        const hubType = this.publishing.hubTarget.type || 'none';
        this.innerHTML = (
            `<section class="settings-section">
                <h3>${L`Asset Hosting`}</h3>
                <form-field field-id="assetHostType"></form-field>
                ${this.renderHostFields(hostType)}
            </section>
            <section class="settings-section">
                <h3>${L`Showcase Hub`}</h3>
                <form-field field-id="hubType"></form-field>
                ${this.renderHubFields(hubType)}
            </section>
            ${this.renderUrlPreview()}`
        );
    }
}

registerSettings(ProjectPublishingSettings);
