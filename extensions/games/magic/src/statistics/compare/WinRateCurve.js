import { median } from '../textAnalysis.js';

function groupWinRates(records) {
    const groups = new Map();
    for (const record of records) {
        const rate = record.cardPower.winRate;
        if (rate === null) continue;
        const group = groups.get(record.rarity) ?? [];
        group.push(rate);
        groups.set(record.rarity, group);
    }
    return groups;
}

export default class WinRateCurve {
    constructor(records) {
        this.medians = new Map();
        for (const [rarity, rates] of groupWinRates(records))
            this.medians.set(rarity, median(rates));
    }

    winRateAboveCurve(record) {
        const rate = record.cardPower.winRate;
        const typical = this.medians.get(record.rarity);
        if (rate === null || typical === undefined) return null;
        return rate - typical;
    }

    annotate(record) {
        return { ...record, winRateAboveCanon: this.winRateAboveCurve(record) };
    }
}
