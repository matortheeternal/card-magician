import semver from 'semver';
import { registryService } from './registryService.js';
import {
    normalizeVersion, selectRelease, dependencyRanges
} from './extensionMetadata.js';

export default class InstallationPlanner {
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

    assertInstalledDependentsSatisfied() {
        for (const entry of this.local.values()) {
            if (this.plan.has(entry.id)) continue;
            this.assertDependentSatisfied(entry);
        }
    }

    assertDependentSatisfied(entry) {
        for (const [id, range] of Object.entries(dependencyRanges(entry.metadata))) {
            const planned = this.plan.get(id);
            if (!planned || semver.satisfies(planned.release.version, range)) continue;
            throw new Error(`${entry.id} requires ${id} ${range}, `
                + `which ${planned.release.version} does not satisfy`);
        }
    }
}
