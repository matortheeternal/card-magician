import { registryService } from './registryService.js';
import { updatePreferences } from './updatePreferences.js';
import { installedExtensions, outdatedExtensions } from './extensionService.js';

let knownUpdates = [];
const listeners = new Set();

export function updateKey(row) {
    return `${row.id}@${row.metadata.version}`;
}

function isWanted(row) {
    return !updatePreferences.isIgnored(row.id, row.metadata.version);
}

export function getKnownUpdates() {
    return knownUpdates;
}

export function knownUpdateCount() {
    return knownUpdates.length;
}

export function onKnownUpdatesChanged(callback) {
    listeners.add(callback);
    return () => listeners.delete(callback);
}

export function trackAvailableUpdates(installed, catalog) {
    knownUpdates = outdatedExtensions(installed, catalog).filter(isWanted);
    for (const callback of listeners) callback(knownUpdates);
    return knownUpdates;
}

export async function availableUpdates() {
    const { extensions: installed } = await installedExtensions();
    const catalog = await registryService.catalog();
    if (registryService.offline) return [];
    await updatePreferences.ready();
    return trackAvailableUpdates(installed, catalog);
}
