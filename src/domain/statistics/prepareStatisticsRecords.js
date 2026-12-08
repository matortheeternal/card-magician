import { packRates } from './packRates.js';

function packRate(registry, record, rates) {
    if (!registry.packEligible(record)) return null;
    return rates.get(registry.cardForRecord(record)) ?? 0;
}

function expectedCopies(rate, packs) {
    return rate === null ? null : rate * packs;
}

export function prepareStatisticsRecords(registry, project, filter, packs = 1) {
    const cards = project?.cards ?? [];
    const { rates, emptyPools } = packRates(project?.pack ?? [], cards, filter);
    const records = cards.map(card => {
        const record = registry.prepare(card, project);
        const rate = packRate(registry, record, rates);
        return { ...record, packRate: rate, expectedCopies: expectedCopies(rate, packs) };
    });
    return { records, emptyPools, packs };
}
