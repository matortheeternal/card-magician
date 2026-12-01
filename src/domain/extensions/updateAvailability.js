import { registryService } from './registryService.js';
import { updatePreferences } from './updatePreferences.js';
import { installedExtensions, outdatedExtensions } from './extensionService.js';

export function updateKey(row) {
    return `${row.id}@${row.metadata.version}`;
}

function isWanted(row) {
    return !updatePreferences.isIgnored(row.id, row.metadata.version);
}

export async function availableUpdates() {
    const { extensions: installed } = await installedExtensions();
    const catalog = await registryService.catalog();
    if (registryService.offline) return [];
    await updatePreferences.ready();
    return outdatedExtensions(installed, catalog).filter(isWanted);
}
