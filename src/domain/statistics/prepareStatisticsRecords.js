import { packRates } from './packRates.js';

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

export function preparePackRecords(registry, project, filter) {
    const cards = project?.cards ?? [];
    const { rates, draws, emptyPools } = packRates(project?.pack ?? [], cards, filter);
    const entries = cards.map(card => {
        const record = registry.prepare(card, project);
        return {
            record: { ...record, packRate: packRate(registry, record, rates) },
            cardDraws: draws.get(card)
        };
    });
    return { entries, emptyPools };
}

export function scalePackRecords({ entries, emptyPools }, packs = 1) {
    const records = entries.map(entry => scaleRecord(entry, packs));
    return { records, emptyPools, packs };
}

export function prepareStatisticsRecords(registry, project, filter, packs = 1) {
    return scalePackRecords(preparePackRecords(registry, project, filter), packs);
}
