import { packRates } from './packRates.js';

function packRate(registry, record, rates) {
    if (!registry.packEligible(record)) return null;
    return rates.get(registry.cardForRecord(record)) ?? 0;
}

export function prepareStatisticsRecords(registry, project, filter) {
    const cards = project?.cards ?? [];
    const { rates, emptyPools } = packRates(project?.pack ?? [], cards, filter);
    const records = cards.map(card => {
        const record = registry.prepare(card, project);
        return { ...record, packRate: packRate(registry, record, rates) };
    });
    return { records, emptyPools };
}
