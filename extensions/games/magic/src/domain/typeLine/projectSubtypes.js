import { getCardModels } from '../cardModels.js';
import { activeBaseTypes, wordsOf } from './typeLineParser.js';

function increment(map, key, label) {
    const entry = map.get(key) ?? { label, count: 0 };
    entry.count++;
    map.set(key, entry);
}

function sortedLabels(map) {
    return [...map.values()]
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .map(entry => entry.label);
}

function recordSubtypeForBases(subtype, bases, byType, parentCounts) {
    const key = subtype.toLowerCase();
    for (const base of bases) {
        if (!byType.has(base)) byType.set(base, new Map());
        increment(byType.get(base), key, subtype);
        if (!parentCounts.has(key)) parentCounts.set(key, new Map());
        increment(parentCounts.get(key), base, base);
    }
}

function recordFaceSubtypes(face, byType, parentCounts) {
    const subtypes = wordsOf(face.subType);
    if (!subtypes.length) return;
    const bases = activeBaseTypes(face.superType);
    if (!bases.length) return;
    for (const subtype of subtypes)
        recordSubtypeForBases(subtype, bases, byType, parentCounts);
}

export function collectProjectSubtypes(project) {
    const byType = new Map();
    const parentCounts = new Map();
    for (const card of project?.cards ?? []) {
        for (const face of getCardModels(card))
            recordFaceSubtypes(face, byType, parentCounts);
    }
    const subtypesByType = new Map();
    for (const [base, counts] of byType.entries())
        subtypesByType.set(base, sortedLabels(counts));
    const parentMap = new Map();
    for (const [subtypeKey, counts] of parentCounts.entries()) {
        const topParent = sortedLabels(counts)[0];
        if (topParent) parentMap.set(subtypeKey, [topParent]);
    }
    return {
        byType: subtypesByType,
        all: sortedLabels(mergeCounts(byType)),
        parentMap
    };
}

function mergeCounts(byType) {
    const merged = new Map();
    for (const counts of byType.values()) {
        for (const [key, entry] of counts.entries()) {
            const existing = merged.get(key) ?? { label: entry.label, count: 0 };
            existing.count += entry.count;
            merged.set(key, existing);
        }
    }
    return merged;
}
