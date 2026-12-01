import platform from '../../shared/platformAdapter.js';
import { registryService } from './registryService.js';
import { packageFilters } from './extensionManager.js';
import {
    dependencyRanges, isOutOfDate, mergeExtensions
} from './extensionMetadata.js';
import InstallationPlanner from './InstallationPlanner.js';
import UpdatePlanner from './UpdatePlanner.js';

const L = localize('extensions');

export function installedExtensions() {
    return platform.getInstalledExtensions();
}

export async function planInstallation(row, release, installed, catalog) {
    const planner = new InstallationPlanner(installed, catalog);
    await planner.visit(row, release);
    planner.assertInstalledDependentsSatisfied();
    return [...planner.plan.values()];
}

export function outdatedExtensions(installed, catalog) {
    return mergeExtensions(catalog, installed).filter(isOutOfDate);
}

export async function planUpdates(rows, installed, catalog) {
    const planner = new UpdatePlanner(installed, catalog);
    for (const row of rows) await planner.add(row);
    return planner.updates;
}

export async function findExtensionUpdates() {
    const { extensions: installed } = await installedExtensions();
    const catalog = await registryService.catalog();
    const rows = outdatedExtensions(installed, catalog);
    const updates = await planUpdates(rows, installed, catalog);
    return { updates, installed, catalog };
}

export async function applyInstallation(plan, progress = () => {}) {
    for (const { row, release } of plan) {
        progress(row.id);
        await platform.installRegistryExtension(row.id, row.type, release.version);
        progress(row.id, true);
    }
}

export function removalDependents(row, installed) {
    return installed.filter(entry => entry.id !== row.id
        && dependencyRanges(entry.metadata)[row.id] !== undefined);
}

export function assertRemovable(row, installed) {
    const dependents = removalDependents(row, installed);
    if (dependents.length)
        throw new Error('Required by: ' + dependents.map(e => e.id).join(', '));
}

export async function removeExtension(row, installed) {
    assertRemovable(row, installed);
    await platform.uninstallRegistryExtension(row.id, row.type);
}

function packageFilename(row, release) {
    return `${row.id.replaceAll('/', '-')}-${release.version}.cmpkg`;
}

export function chooseDownloadDestination(row, release) {
    return platform.saveSingleFileDialog(
        L`Save extension package`, packageFilename(row, release), packageFilters()
    );
}

export function downloadExtension(row, release, destination) {
    return platform.downloadRegistryExtension(row.id, release.version, destination);
}
