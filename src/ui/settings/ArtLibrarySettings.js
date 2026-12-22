import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { esc } from '../../shared/htmlUtils.js';
import { artSourcePreferences } from '../../domain/artSources/artSourcePreferences.js';
import { getArtSource } from '../../domain/artSources/artSources.js';

const L = localize('art-library-settings');

function fields() {
    return [{
        id: 'aetherIndexUrl',
        label: L`aether-index address`,
        placeholder: 'http://localhost:8080',
        eventKey: 'sl-change'
    }];
}

function reportStatus({ ready, artworks }) {
    if (!ready) return toast.warning(L`aether-index is running but not ready yet.`);
    const count = artworks.toLocaleString();
    toast.success(L`Connected to aether-index with ${count} artworks.`);
}

export default class ArtLibrarySettings extends CardMagicianSettings {
    static id = 'cm-art-library-settings';
    static parentId = 'cm-application-settings';
    static label = L`Art library`;
    static groupWeight = 155;

    static hide() {
        return !platform.canManageArtLibrary;
    }

    static search(query) {
        return fields().filter(field => this.fieldMatches(field, query));
    }

    get fields() {
        return fields();
    }

    connectedCallback() {
        void this.initialize();
    }

    async initialize() {
        await artSourcePreferences.ready();
        this.model = { aetherIndexUrl: artSourcePreferences.aetherIndexUrl };
        super.connectedCallback();
    }

    bind() {
        this.handleEvents('click', { testConnection: () => this.testConnection() });
        this.on('cm-field-changed', () => {
            void artSourcePreferences.setAetherIndexUrl(this.model.aetherIndexUrl);
        });
    }

    async testConnection() {
        try {
            reportStatus(await (await getArtSource()).status());
        } catch (error) {
            toast.warning(L`Could not reach aether-index: ${error.message}`);
        }
    }

    render() {
        const hint = L`Discover searches this aether-index server for art.`;
        this.innerHTML = `<form>
            <form-field field-id="aetherIndexUrl"></form-field>
            <p class="text-muted"><small>${esc(hint)}</small></p>
            <sl-button size="small" outline data-click-action="testConnection">
                ${L`Test connection`}
            </sl-button>
        </form>`;
    }
}

registerSettings(ArtLibrarySettings);
