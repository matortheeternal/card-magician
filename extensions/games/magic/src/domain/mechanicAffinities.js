import Oracle from 'oracle-of-pie';
import { getPrintedColors } from './ColorIdentity.js';
import { mechanicKey, parsedMechanicKeys } from './parsedMechanics.js';

function oracleDefinitions(entries) {
    const definitions = { keywords: [], actions: [], tokens: [] };
    for (const { kind, definition } of entries) {
        if (definition.disabled || !Object.hasOwn(definitions, kind)) continue;
        definitions[kind].push({ name: definition.name });
    }
    return definitions;
}

function faceMechanics(face, oracle) {
    const { name, rulesText: text } = face;
    return parsedMechanicKeys(oracle.parseFace({ name: name ?? '', text }));
}

function cardEvidence(card, oracle) {
    const evidence = new Map();
    for (const face of card.faces) {
        if (!face.rulesText?.trim()) continue;
        const [color, other] = getPrintedColors(face);
        if (!color || other) continue;
        const keys = evidence.get(color) ?? new Set();
        for (const key of faceMechanics(face, oracle)) keys.add(key);
        evidence.set(color, keys);
    }
    return evidence;
}

function countEvidence(counts, color, key) {
    const countsByColor = counts.get(key);
    if (!countsByColor) return;
    countsByColor[color] = (countsByColor[color] ?? 0) + 1;
}

function countCard(counts, evidence) {
    for (const [color, keys] of evidence)
        keys.forEach(key => countEvidence(counts, color, key));
}

function tierFor(count, peak) {
    if (count === peak) return 'primary';
    if (count >= peak / 2) return 'secondary';
    return 'tertiary';
}

function inferEntry(entry, counts) {
    if (Object.hasOwn(entry.definition, 'tiers')) return entry;
    const byColor = counts.get(mechanicKey(entry.kind, entry.definition.name));
    const peak = Math.max(0, ...Object.values(byColor ?? {}));
    if (!peak) return entry;
    const tiers = Object.fromEntries(Object.entries(byColor).map(([color, count]) =>
        [color, tierFor(count, peak)]));
    return { ...entry, definition: { ...entry.definition, tiers } };
}

const SLICE_MS = 12;

function nextTask() {
    return new Promise(resolve => { setTimeout(resolve, 0); });
}

function pendingAffinityCounts(entries) {
    const counts = new Map();
    for (const { kind, definition } of entries) {
        if (definition.disabled || Object.hasOwn(definition, 'tiers')) continue;
        counts.set(mechanicKey(kind, definition.name), {});
    }
    return counts;
}

export function inferMechanicAffinities(entries, cards) {
    const counts = pendingAffinityCounts(entries);
    if (!counts.size) return entries;
    const oracle = new Oracle({ definitions: oracleDefinitions(entries) });
    for (const card of cards) countCard(counts, cardEvidence(card, oracle));
    return entries.map(entry => inferEntry(entry, counts));
}

export async function inferMechanicAffinitiesAsync(entries, cards, { onCard } = {}) {
    const counts = pendingAffinityCounts(entries);
    if (!counts.size) {
        for (const card of cards) onCard?.(card);
        return entries;
    }
    const oracle = new Oracle({ definitions: oracleDefinitions(entries) });
    let deadline = performance.now() + SLICE_MS;
    for (const card of cards) {
        countCard(counts, cardEvidence(card, oracle));
        onCard?.(card);
        if (performance.now() < deadline) continue;
        await nextTask();
        deadline = performance.now() + SLICE_MS;
    }
    return entries.map(entry => inferEntry(entry, counts));
}
