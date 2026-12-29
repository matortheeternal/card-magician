import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { esc } from '../../shared/htmlUtils.js';
import { artSourcePreferences } from '../../domain/artSources/artSourcePreferences.js';
import {
    artCourierPreferences, defaultCourierFolder
} from '../../domain/artLibrary/courier/artCourierPreferences.js';
import { getArtSource } from '../../domain/artSources/artSources.js';
import { shareDuplicateArt } from '../../domain/artLibrary/shareDuplicateArt.js';
import { artLibrary } from '../../domain/artLibrary/ArtLibrary.js';
import { formatByteSize } from '../../shared/formatByteSize.js';
import * as progress from '../systems/progressSystem.js';
import { imageCountLabel } from '../components/artBrowser/imageCountLabel.js';

const L = localize('art-library-settings');

function fields() {
    return [{
        id: 'aetherIndexUrl',
        label: L`aether-index address`,
        placeholder: 'http://localhost:8080',
        eventKey: 'change'
    }, {
        id: 'showCourierInbox',
        type: 'switch',
        label: L`Show the Art Courier inbox`
    }, {
        id: 'courierFolder',
        label: L`Art Courier folder`,
        placeholder: defaultCourierFolder(),
        eventKey: 'change'
    }];
}

async function saveCourierPreference(save) {
    await save();
    await artLibrary.reloadInbox();
}

const savers = {
    aetherIndexUrl: value => artSourcePreferences.setAetherIndexUrl(value),
    showCourierInbox: value => saveCourierPreference(
        () => artCourierPreferences.setEnabled(value)
    ),
    courierFolder: value => saveCourierPreference(
        () => artCourierPreferences.setFolder(value)
    )
};

function reportStatus({ ready, artworks }) {
    if (!ready) return toast.warning(L`aether-index is running but not ready yet.`);
    const count = artworks.toLocaleString();
    toast.success(L`Connected to aether-index with ${count} artworks.`);
}

function reportSharing({ shared, already, failed, bytes }) {
    if (failed) toast.warning(L`${imageCountLabel(failed)} could not be shared.`);
    if (shared) {
        const images = imageCountLabel(shared);
        const saved = formatByteSize(bytes);
        return toast.success(L`Shared ${images} with the library, saving ${saved}.`);
    }
    if (already) return toast.info(L`These images already share the library's files.`);
    if (!failed) toast.info(L`No images in that folder match art library images.`);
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
        await Promise.all([artSourcePreferences.ready(), artCourierPreferences.ready()]);
        this.model = {
            aetherIndexUrl: artSourcePreferences.aetherIndexUrl,
            showCourierInbox: artCourierPreferences.enabled,
            courierFolder: artCourierPreferences.customFolder
        };
        super.connectedCallback();
    }

    bind() {
        this.handleEvents('click', {
            testConnection: () => this.testConnection(),
            shareDuplicates: () => this.shareDuplicates()
        });
        this.on('cm-field-changed', ({ detail }) => {
            void savers[detail.fieldId](this.model[detail.fieldId]);
        });
    }

    async testConnection() {
        try {
            reportStatus(await (await getArtSource()).status());
        } catch (error) {
            toast.warning(L`Could not reach aether-index: ${error.message}`);
        }
    }

    async shareDuplicates() {
        const label = L`Share duplicate art in a folder`;
        const folder = await platform.openFolderDialog(label);
        if (folder) await this.shareDuplicatesIn(folder);
    }

    async shareDuplicatesIn(folder) {
        const title = L`Sharing duplicate art`;
        reportSharing(await progress.run({ title }, reporter => {
            return shareDuplicateArt(folder, reporter);
        }));
    }

    render() {
        const hint = L`Discover searches this aether-index server for art.`;
        const courierHint = L`Art saved with Art Courier waits in the Inbox.`;
        const shareHint = [
            L`Card art taken from the library shares the library's file on disk.`,
            L`For earlier images, choose a folder such as your projects folder.`
        ].join(' ');
        this.innerHTML = `<form>
            <form-field field-id="aetherIndexUrl"></form-field>
            <p class="text-muted"><small>${esc(hint)}</small></p>
            <ltc-button size="small" variant="outline" data-click-action="testConnection">
                ${L`Test connection`}
            </ltc-button>
        </form>
        <section>
            <h3>${L`Art Courier`}</h3>
            <form>
                <form-field field-id="showCourierInbox"></form-field>
                <form-field field-id="courierFolder"></form-field>
            </form>
            <p class="text-muted"><small>${esc(courierHint)}</small></p>
        </section>
        <section class="art-library-sharing">
            <h3>${L`Duplicate art`}</h3>
            <p class="text-muted"><small>${esc(shareHint)}</small></p>
            <ltc-button size="small" variant="outline"
                data-click-action="shareDuplicates">
                ${L`Share duplicate art…`}
            </ltc-button>
        </section>`;
    }
}

registerSettings(ArtLibrarySettings);
