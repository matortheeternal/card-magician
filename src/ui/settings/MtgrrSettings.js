import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import platform from '../../shared/platformAdapter.js';
import { esc } from '../../shared/htmlUtils.js';
import * as progress from '../systems/progressSystem.js';
import {
    MTGRR_PROVIDERS, mtgrrPreferences
} from '../../domain/import/images/mtgrrPreferences.js';

const L = localize('mtgrr-settings');
const RELEASES_URL = 'https://github.com/matortheeternal/mtgrr/releases/latest';

function providerNames() {
    return {
        auto: L`Automatic (WebGPU, else CPU)`,
        webgpu: L`WebGPU`,
        cpu: L`CPU`,
        cuda: L`CUDA (NVIDIA)`,
        dml: L`DirectML (Windows)`
    };
}

function fields() {
    const names = providerNames();
    return [{
        id: 'executable',
        label: L`mtgrr path`,
        description: L`The mtgrr executable Card Magician runs to read card images.`,
        eventKey: 'change'
    }, {
        id: 'provider',
        type: 'select',
        label: L`Processor`,
        description: L`Where mtgrr runs its models. Automatic uses the graphics card
            when it can.`,
        options: MTGRR_PROVIDERS.map(id => ({ id, name: names[id] }))
    }];
}

const savers = {
    executable: value => mtgrrPreferences.setExecutable(value),
    provider: value => mtgrrPreferences.setProvider(value)
};

export default class MtgrrSettings extends CardMagicianSettings {
    static id = 'cm-mtgrr-settings';
    static parentId = 'cm-application-settings';
    static label = L`mtgrr`;
    static groupWeight = 125;

    static hide() {
        return !platform.canRunCardReader;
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
        await mtgrrPreferences.ready();
        this.model = {
            executable: mtgrrPreferences.executable,
            provider: mtgrrPreferences.provider
        };
        super.connectedCallback();
    }

    render() {
        const intro = L`mtgrr reads card images so they can be imported as cards.
            Download it, then click Locate mtgrr.`;
        this.innerHTML = `<p class="text-muted">${esc(intro)}</p>
        <form>
            <form-field field-id="executable"></form-field>
            <form-field field-id="provider"></form-field>
        </form>
        <p>
            <ltc-button data-click-action="download">
                <ltc-icon data-slot="prefix" name="download"></ltc-icon>
                ${L`Download mtgrr`}
            </ltc-button>
            <ltc-button data-click-action="locate">
                <ltc-icon data-slot="prefix" name="folder2-open"></ltc-icon>
                ${L`Locate mtgrr`}
            </ltc-button>
        </p>
        <section>
            <h3>${L`Models`}</h3>
            <p class="text-muted"><small>${esc(L`mtgrr downloads its models the first
                time it reads card images. Download them now to import offline later.`)}
            </small></p>
            <p>
                <ltc-button size="small" variant="outline"
                    data-click-action="checkVersion">
                    ${L`Check version`}
                </ltc-button>
                <ltc-button size="small" variant="outline"
                    data-click-action="downloadModels">
                    ${L`Download models`}
                </ltc-button>
            </p>
        </section>`;
    }

    bind() {
        this.handleEvents('click', {
            download: () => platform.openUrl(RELEASES_URL),
            locate: () => this.locate(),
            checkVersion: () => this.checkVersion(),
            downloadModels: () => this.downloadModels()
        });
        this.on('cm-field-changed', ({ detail }) => {
            void savers[detail.fieldId](this.model[detail.fieldId]);
        });
    }

    async locate() {
        const filename = await platform.openSingleFileDialog(L`Locate mtgrr`);
        if (!filename) return;
        this.model.executable = filename;
        changed(this.model);
        await mtgrrPreferences.setExecutable(filename);
    }

    async checkVersion() {
        try {
            toast.success(await platform.mtgrrVersion(mtgrrPreferences.executable));
        } catch (error) {
            toast.warning(L`Could not run mtgrr: ${error.message}`);
        }
    }

    async downloadModels() {
        const title = L`Downloading mtgrr models...`;
        try {
            await progress.run({ title }, () => {
                return platform.mtgrrDownloadModels(mtgrrPreferences.executable);
            });
            toast.success(L`The mtgrr models are ready.`);
        } catch (error) {
            log('user').error('Could not download the mtgrr models', error);
        }
    }
}

registerSettings(MtgrrSettings);
