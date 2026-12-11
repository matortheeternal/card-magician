import { packRates } from './packRates.js';

const SLICE_MS = 12;

function nextTask() {
    return new Promise(resolve => {
        setTimeout(resolve, 0);
    });
}

function packRate(registry, record, rates) {
    if (!registry.packEligible(record)) return null;
    return rates.get(registry.cardForRecord(record)) ?? 0;
}

function expectedCopies(rate, packs) {
    return rate === null ? null : rate * packs;
}

function packDraws(rate, cardDraws = [], packs) {
    if (rate === null) return null;
    return cardDraws.map(draw => ({ ...draw, count: draw.count * packs }));
}

function scaleRecord({ record, cardDraws }, packs) {
    return {
        ...record,
        expectedCopies: expectedCopies(record.packRate, packs),
        packDraws: packDraws(record.packRate, cardDraws, packs)
    };
}

function prepareEntry(registry, card, project, rates, draws) {
    const record = registry.prepare(card, project);
    return {
        record: { ...record, packRate: packRate(registry, record, rates) },
        cardDraws: draws.get(card)
    };
}

export function preparePackRecords(registry, project, filter) {
    const cards = project?.cards ?? [];
    const { rates, draws, emptyPools } = packRates(project?.pack ?? [], cards, filter);
    const entries = cards.map(card =>
        prepareEntry(registry, card, project, rates, draws));
    return { entries, emptyPools };
}

export async function preparePackRecordsAsync(
    registry, project, filter, isCurrent = () => true
) {
    const cards = project?.cards ?? [];
    const { rates, draws, emptyPools } = packRates(project?.pack ?? [], cards, filter);
    const entries = [];
    let deadline = performance.now() + SLICE_MS;
    for (const card of cards) {
        entries.push(prepareEntry(registry, card, project, rates, draws));
        if (performance.now() < deadline) continue;
        await nextTask();
        if (!isCurrent()) return null;
        deadline = performance.now() + SLICE_MS;
    }
    return { entries, emptyPools };
}

export function scalePackRecords({ entries, emptyPools }, packs = 1) {
    const records = entries.map(entry => scaleRecord(entry, packs));
    return { records, emptyPools, packs };
}

export function prepareStatisticsRecords(registry, project, filter, packs = 1) {
    return scalePackRecords(preparePackRecords(registry, project, filter), packs);
}

export async function prepareStatisticsRecordsAsync(
    registry, project, filter, packs = 1, isCurrent = () => true
) {
    const prepared = await preparePackRecordsAsync(registry, project, filter, isCurrent);
    if (!prepared) return null;
    return scalePackRecords(prepared, packs);
}
