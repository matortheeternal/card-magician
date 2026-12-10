import { median } from '../textAnalysis.js';

function groupPoints(records) {
    const groups = new Map();
    for (const record of records) {
        const points = record.cardPower.creaturePoints?.total;
        if (points === undefined || record.manaValue === null) continue;
        const group = groups.get(record.manaValue) ?? [];
        group.push(points);
        groups.set(record.manaValue, group);
    }
    return groups;
}

export default class PowerCurve {
    constructor(records) {
        this.medians = new Map();
        for (const [manaValue, points] of groupPoints(records))
            this.medians.set(manaValue, median(points));
    }

    pointsAboveCurve(record) {
        const points = record.cardPower.creaturePoints?.total;
        const typical = this.medians.get(record.manaValue);
        if (points === undefined || typical === undefined) return null;
        return points - typical;
    }

    annotate(record) {
        return { ...record, pointsAboveCurve: this.pointsAboveCurve(record) };
    }
}
