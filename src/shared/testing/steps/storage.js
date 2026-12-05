import { eventually } from '../testUtils.js';
import { selectSettingsTab } from './settings.js';

const MEASURE_TIMEOUT = 20000;

export async function openStorageSettings() {
    const workspace = await window.cmTest.openSettings();
    const settings = await selectSettingsTab(workspace, 'cm-storage-settings');
    return { workspace, settings };
}

export function findStorageEntry(settings, id) {
    return [...settings.querySelectorAll('cm-storage-entry')]
        .find(entry => entry.location.id === id);
}

export async function storageUsage(entry) {
    await eventually(() => !entry.usageElement.textContent.includes('Measuring'), {
        timeout: MEASURE_TIMEOUT
    });
    return entry.usageElement.textContent;
}

export async function clearStorage(settings, id) {
    const entry = findStorageEntry(settings, id);
    await storageUsage(entry);
    await window.cmTest.click(entry.actionButton);
    await eventually(() => !entry.actionButton.loading);
    return storageUsage(entry);
}
