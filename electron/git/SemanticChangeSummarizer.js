const CARD_YML_PATH = /^cards\/(.+)\.yml$/i;
const CARD_FILE_PATH = /^cards\//i;
const DIST_PATH = /^dist\//i;
const PROJECT_FILE_PATH = /\.cmproj$/i;
const CONFLICT_CODES = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU']);

function classifyChangeKind(code) {
    if (CONFLICT_CODES.has(code)) return 'conflict';
    if (code.includes('?') || code.includes('A')) return 'added';
    if (code.includes('D')) return 'removed';
    return 'modified';
}

function classifyDomain(filePath) {
    const cardMatch = filePath.match(CARD_YML_PATH);
    if (cardMatch) return { area: 'card', label: cardMatch[1] };
    if (CARD_FILE_PATH.test(filePath)) return { area: 'art', label: filePath };
    if (PROJECT_FILE_PATH.test(filePath)) return { area: 'project', label: filePath };
    if (DIST_PATH.test(filePath)) return { area: 'export', label: filePath };
    return { area: 'other', label: filePath };
}

export function parsePorcelainStatus(stdout) {
    if (!stdout) return [];
    const tokens = stdout.split('\0').filter(Boolean);
    const entries = [];
    for (let index = 0; index < tokens.length; index += 1) {
        const token = tokens[index];
        const code = token.slice(0, 2);
        const filePath = token.slice(3);
        if (code.startsWith('R') || code.startsWith('C')) index += 1;
        const domain = classifyDomain(filePath);
        entries.push({
            code,
            filePath,
            kind: classifyChangeKind(code),
            area: domain.area,
            label: domain.label
        });
    }
    return entries;
}

function pluralize(count, singular, plural) {
    return `${count} ${count === 1 ? singular : plural}`;
}

function countByCategory(entries) {
    const counts = { added: 0, modified: 0, removed: 0, project: 0, other: 0 };
    for (const entry of entries) {
        if (entry.area === 'card') {
            counts[entry.kind] = (counts[entry.kind] || 0) + 1;
            continue;
        }
        const key = entry.area === 'project' ? 'project' : 'other';
        counts[key] += 1;
    }
    return counts;
}

function formatCountParts(counts) {
    const parts = [];
    if (counts.added) parts.push(`Added ${pluralize(counts.added, 'card', 'cards')}`);
    if (counts.modified)
        parts.push(`Edited ${pluralize(counts.modified, 'card', 'cards')}`);
    if (counts.removed)
        parts.push(`Removed ${pluralize(counts.removed, 'card', 'cards')}`);
    if (counts.project) parts.push('Updated project settings');
    return parts;
}

export function summarizeChanges(entries) {
    if (!entries.length) return 'No changes';
    const counts = countByCategory(entries);
    const parts = formatCountParts(counts);
    if (parts.length) return parts.join(', ');
    return `Updated ${pluralize(entries.length, 'file', 'files')}`;
}
