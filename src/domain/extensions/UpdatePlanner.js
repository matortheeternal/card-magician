import semver from 'semver';
import InstallationPlanner from './InstallationPlanner.js';
import ExtensionUpdate from './ExtensionUpdate.js';
import { registryService } from './registryService.js';
import {
    dependencyRanges, normalizeVersion, selectRelease
} from './extensionMetadata.js';

const L = localize('extensions');

function isUpgrade(release, row) {
    const installed = normalizeVersion(row.installed?.version);
    return !!release && (!installed || semver.gt(release.version, installed));
}

export default class UpdatePlanner extends InstallationPlanner {
    requested = new Set();
    blocked = [];

    async add(row) {
        const snapshot = new Map(this.plan);
        try {
            await this.visit(row, await this.latestRelease(row));
            this.assertInstalledDependentsSatisfied();
            this.assertPlannedDependenciesSatisfied();
            this.requested.add(row.id);
        } catch (error) {
            this.plan = snapshot;
            this.visiting.clear();
            this.blocked.push({ row, error });
        }
    }

    async latestRelease(row) {
        const release = selectRelease(await registryService.versions(row.id));
        if (!isUpgrade(release, row))
            throw new Error(L`No compatible update is available.`);
        return release;
    }

    plannedVersion(id) {
        return this.plan.get(id)?.release.version
            ?? normalizeVersion(this.local.get(id)?.version);
    }

    assertPlannedDependenciesSatisfied() {
        for (const { row, release } of this.plan.values())
            this.assertDependenciesSatisfied(row.id, release.metadata);
    }

    assertDependenciesSatisfied(id, metadata = {}) {
        for (const [dependency, range] of Object.entries(dependencyRanges(metadata))) {
            const version = this.plannedVersion(dependency);
            if (!version || semver.satisfies(version, range)) continue;
            throw new Error(`${id} requires ${dependency} ${range}, `
                + `which ${version} does not satisfy`);
        }
    }

    requirersOf(id) {
        const requirers = [];
        for (const { row, release } of this.plan.values()) {
            if (row.id === id) continue;
            if (dependencyRanges(release.metadata ?? {})[id] === undefined) continue;
            requirers.push(row.id);
        }
        return requirers;
    }

    get updates() {
        const updates = [];
        for (const { row, release } of this.plan.values()) {
            updates.push(new ExtensionUpdate(row, release, {
                requested: this.requested.has(row.id),
                requiredBy: this.requirersOf(row.id)
            }));
        }
        for (const { row, error } of this.blocked)
            updates.push(new ExtensionUpdate(row, null, { error }));
        return updates;
    }
}
