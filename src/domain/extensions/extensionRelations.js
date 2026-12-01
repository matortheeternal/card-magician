import semver from 'semver';
import { dependencyRanges, normalizeVersion } from './extensionMetadata.js';

function satisfies(version, range) {
    const normalized = normalizeVersion(version);
    return !!normalized && !!semver.validRange(range)
        && semver.satisfies(normalized, range);
}

function dependencyStatus(row, range) {
    if (!row) return 'unavailable';
    if (!row.installed) return 'not-installed';
    if (satisfies(row.installed.version, range)) return 'installed';
    return 'incompatible';
}

export function dependenciesOf(metadata, rowsById) {
    const dependencies = [];
    for (const [id, range] of Object.entries(dependencyRanges(metadata))) {
        const row = rowsById.get(id) ?? null;
        dependencies.push({ id, range, row, status: dependencyStatus(row, range) });
    }
    return dependencies;
}

export function dependentsOf(id, rows) {
    const dependents = [];
    for (const row of rows) {
        if (row.id === id) continue;
        const range = dependencyRanges(row.metadata ?? {})[id];
        if (range === undefined) continue;
        dependents.push({ id: row.id, range, row });
    }
    return dependents;
}
