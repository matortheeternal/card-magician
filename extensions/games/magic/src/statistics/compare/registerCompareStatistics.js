import reports from './compareReports.json';
import { localizeReport } from '../localization.js';

const L = localize('game-magic-statistics');

export function registerCompareStatistics(registry) {
    registry.registerDimension('comparison-set', {
        label: L`Set`,
        values: record => [record.comparisonSet],
        categories: records => records[0]?.comparisonSets ?? []
    });
    registry.registerFilter('commons', {
        label: L`Commons`, test: record => record.rarity === 'common'
    });
    for (const [id, definition] of Object.entries(reports))
        registry.registerReport(id, localizeReport(definition));
}
