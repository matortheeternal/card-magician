import CardMagicianExporter from '../CardMagicianExporter.js';
import { addNativeExporter } from '../exporterManager.js';
import { buildStatisticsDataset } from './buildStatisticsDataset.js';
import { formatStatisticsCsv } from './formatStatisticsCsv.js';
import TextArtifact from './TextArtifact.js';

const L = localize('statistics-exporter');

export const STATISTICS_EXPORTER_ID = 'StatisticsExporter';
export const STATISTICS_JSON_FILE_NAME = 'statistics.json';
export const STATISTICS_CSV_FILE_NAME = 'statistics.csv';
const DEFAULT_PACK_SCALE = 1;

export default class StatisticsExporter extends CardMagicianExporter {
    saveOutputs = true;

    async prepare() {
        const filter = (cards, expression) => activeGame.filter(cards, expression);
        this.dataset = buildStatisticsDataset(
            activeGame.statistics,
            activeProject,
            filter,
            DEFAULT_PACK_SCALE
        );
    }

    async *produce() {
        const json = `${JSON.stringify(this.dataset, null, 2)}\n`;
        yield {
            filePath: STATISTICS_JSON_FILE_NAME,
            artifact: new TextArtifact(json)
        };
        yield {
            filePath: STATISTICS_CSV_FILE_NAME,
            artifact: new TextArtifact(formatStatisticsCsv(this.dataset))
        };
    }

    getOutputCount() {
        return 2;
    }
}

addNativeExporter({
    id: STATISTICS_EXPORTER_ID,
    label: L`Statistics Data`,
    folder: 'statistics',
    description: L`Exports raw per-card statistics data as JSON and CSV.`,
    version: '1.0.0',
    ExporterClass: StatisticsExporter
});
