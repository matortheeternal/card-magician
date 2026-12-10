import reports from './powerReports.json';
import { localizeReport } from '../localization.js';
import { registerPowerDimensions } from './registerPowerDimensions.js';
import { registerPowerFields } from './registerPowerFields.js';

const L = localize('game-magic-statistics');
const OUTLIER_GAP = 3;

const isScored = record => Boolean(record.cardPower.creaturePoints);
const isEstimated = record => Boolean(record.cardPower.parsed);
const isRated = record => record.cardPower.winRate !== null;
const isCanonFlagged = record => record.cardPower.canonFlags.length > 0;
const isAboveCurve = record => record.pointsAboveCurve >= OUTLIER_GAP;
const isBelowCurve = record => record.pointsAboveCurve <= -OUTLIER_GAP;

function registerFilters(registry) {
    const filters = [
        ['scored-creatures', L`Creatures`, isScored],
        ['estimated', L`Recognized cards`, isEstimated],
        ['rated', L`Rated cards`, isRated],
        ['mono-colored', L`Mono-colored cards`, record => record.colorCount === 1],
        ['canon-flagged', L`Cards beyond canon`, isCanonFlagged],
        ['above-curve', L`Above the curve`, isAboveCurve],
        ['below-curve', L`Below the curve`, isBelowCurve]
    ];
    for (const [id, label, test] of filters)
        registry.registerFilter(id, { label, test });
}

export function registerPowerStatistics(registry) {
    registerPowerDimensions(registry);
    registerPowerFields(registry);
    registerFilters(registry);
    for (const [id, definition] of Object.entries(reports))
        registry.registerReport(id, localizeReport(definition));
}
