import semver from 'semver';
import platform from '../../shared/platformAdapter.js';
import { getLoadedExporters } from '../export/exporterManager.js';
import { registryService } from './registryService.js';
import {
    normalizeVersion, selectRelease, dependencyRanges
} from './extensionMetadata.js';

export async function installedExtensions() {
    const result = await platform.getInstalledExtensions();
    for (const exporter of getLoadedExporters(true).filter(e => e.native)) {
        result.extensions.push({
            id: exporter.id, type: 'exporter', version: exporter.version,
            bundled: true, builtIn: true,
            metadata: { id: exporter.id, version: exporter.version,
                label: exporter.label, description: exporter.description }
        });
    }
    return result;
}

class InstallationPlanner {
    plan = new Map();
    visiting = new Set();

    constructor(installed, catalog) {
        this.local = new Map(installed.map(entry => [entry.id, entry]));
        this.available = new Map(catalog.map(entry => [entry.id, entry]));
    }

    async visit(extension, candidate) {
        if (this.visiting.has(extension.id))
            throw new Error(`Circular extension dependency: ${extension.id}`);
        this.visiting.add(extension.id);
        for (const [id, range] of Object.entries(dependencyRanges(candidate.metadata)))
            await this.require(id, range);
        this.visiting.delete(extension.id);
        this.plan.set(extension.id, { row: extension, release: candidate });
    }

    async require(id, range) {
        if (!semver.validRange(range)) throw new Error(`Invalid dependency: ${id}`);
        const selected = this.plan.get(id);
        const current = selected?.release.version
            ?? normalizeVersion(this.local.get(id)?.version);
        if (current && semver.satisfies(current, range)) return;
        if (selected) throw new Error(`Conflicting dependency versions: ${id}`);
        const dependency = this.available.get(id);
        if (!dependency)
            throw new Error(`Required extension unavailable: ${id} ${range}`);
        const best = selectRelease(await registryService.versions(id), range);
        if (!best) throw new Error(`No compatible release for ${id} ${range}`);
        await this.visit(dependency, best);
    }
}

export async function planInstallation(row, release, installed, catalog) {
    const planner = new InstallationPlanner(installed, catalog);
    await planner.visit(row, release);
    return [...planner.plan.values()];
}

export async function applyInstallation(plan, progress = () => {}) {
    for (const { row, release } of plan) {
        progress(row.id);
        await platform.installRegistryExtension(row.id, row.type, release.version);
        progress(row.id, true);
    }
}

export function removalDependents(row, installed) {
    const fallback = normalizeVersion(row.installed.bundledVersion);
    return installed.filter(entry => {
        if (entry.id === row.id) return false;
        const range = dependencyRanges(entry.metadata)[row.id];
        return range !== undefined && !(fallback && semver.satisfies(fallback, range));
    });
}

export async function removeExtension(row, installed) {
    if (row.installed.bundled)
        throw new Error('Bundled extensions cannot be removed.');
    const dependents = removalDependents(row, installed);
    if (dependents.length)
        throw new Error('Required by: ' + dependents.map(e => e.id).join(', '));
    await platform.uninstallRegistryExtension(row.id, row.type);
}
