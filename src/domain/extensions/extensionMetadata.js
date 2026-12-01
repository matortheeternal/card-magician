import semver from 'semver';

const MAJOR_MINOR_PATTERN = /^\d+\.\d+$/;

export function normalizeVersion(value) {
    if (typeof value !== 'string') return null;
    return semver.valid(MAJOR_MINOR_PATTERN.test(value) ? `${value}.0` : value);
}

export function isCompatible(metadata, appVersion = appEnvironment.version) {
    return Object.entries(metadata.compatibility ?? {}).every(([key, range]) =>
        key === 'cardMagician' && !!semver.validRange(range)
        && semver.satisfies(appVersion, range));
}

export function selectRelease(versions, range = '*') {
    return versions.filter(release => release.state === 'published'
        && normalizeVersion(release.version) && isCompatible(release.metadata ?? {})
        && semver.satisfies(release.version, range))
        .sort((a, b) => semver.rcompare(a.version, b.version))[0] ?? null;
}

export function dependencyRanges(metadata) {
    const dependencies = { ...metadata.dependencies };
    if (metadata.gameId) dependencies[metadata.gameId] ??= metadata.gameVersion ?? '*';
    for (const id of [
        ...(metadata.card ?? []),
        ...Object.values(metadata.subcards ?? {}).flat()
    ]) dependencies[id] ??= '*';
    return dependencies;
}

export function mergeExtensions(catalog, installed) {
    const rows = new Map(catalog.map(extension => [
        extension.id, { ...extension, remote: true }
    ]));
    for (const local of installed) {
        const row = rows.get(local.id) ?? {
            id: local.id, type: local.type, metadata: local.metadata
        };
        row.installed = local;
        rows.set(local.id, row);
    }
    return [...rows.values()].sort((a, b) => a.id.localeCompare(b.id));
}

const sourceFilters = {
    installed: row => !!row.installed,
    remote: row => !!row.remote
};

function matchesQuery(row, terms) {
    const values = [row.id, row.metadata?.label, row.metadata?.name,
                    row.metadata?.description, row.metadata?.author];
    return terms.every(term => values.some(value => typeof value === 'string'
        && value.toLowerCase().includes(term)));
}

export function filterExtensions(rows, { query = '', type = '', source = 'remote' }) {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const inSource = sourceFilters[source];
    return rows.filter(row => (!type || row.type === type)
        && inSource(row) && matchesQuery(row, terms));
}
