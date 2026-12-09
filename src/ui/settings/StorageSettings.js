import CardMagicianSettings from './CardMagicianSettings.js';
import { registerSettings } from './settingsRegistry.js';
import { createStorageLocations } from './storage/storageLocations.js';
import { escapeHTML } from '../../shared/htmlUtils.js';
import '../components/storageEntry/StorageEntry.js';

const L = localize('storage-settings');

function createEntry(location) {
    const entry = document.createElement('cm-storage-entry');
    entry.location = location;
    return entry;
}

export default class StorageSettings extends CardMagicianSettings {
    static id = 'cm-storage-settings';
    static parentId = 'cm-application-settings';
    static label = L`Storage`;
    static groupWeight = 160;

    static async search() {
        return [];
    }

    get entriesElement() {
        return this.querySelector('.storage-entries');
    }

    get entries() {
        return this.querySelectorAll('cm-storage-entry');
    }

    activate() {
        for (const entry of this.entries) void entry.measure();
    }

    bind() {
        this.on('storage-action', event => this.perform(event.target));
    }

    async perform(entry) {
        entry.busy = true;
        try {
            await entry.location.action.perform();
        } catch (error) {
            log('user').error(`Storage action failed for ${entry.location.id}`, error);
            await dialog.alert(L`Could not complete the action: ${error.message}`);
        } finally {
            entry.busy = false;
        }
        await entry.measure();
    }

    render() {
        this.innerHTML = (
            `<p class="text-muted">${escapeHTML(L`Disk space used by Card Magician on
                this computer. Projects are stored in their own folders and are not
                included.`)}</p>
            <section class="storage-entries"></section>`
        );
        this.entriesElement.append(...createStorageLocations().map(createEntry));
    }
}

registerSettings(StorageSettings);
