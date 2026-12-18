import { addNativeExporter } from '../exporterManager.js';
import { splitExporterParams } from './parallelExport.js';
import '../CardMagicianExporter.js';
import '../CardSheetExporter/CardSheetExporter.js';

const sheets = { CardSheetExporter: '^1.0' };
const savedSheets = { TestSavedSheets: '^1.0' };
// Exporters that aren't internal can't be split off from the main window.
const testExporters = [
    { id: 'TestSplitImages', parallel: true, dependencies: sheets },
    { id: 'TestSplitImagesUsed', parallel: true, dependencies: sheets },
    { id: 'TestUsesImages', dependencies: { TestSplitImagesUsed: '^1.0' } },
    { id: 'TestUsesSheets', dependencies: sheets },
    { id: 'TestPlain' },
    { id: 'TestSavedSheets', internal: false },
    { id: 'TestSplitSavedSheets', parallel: true, dependencies: savedSheets }
];
for (const exporter of testExporters)
    addNativeExporter({ internal: true, version: '1.0', ...exporter });

function params(...ids) {
    return ids.map(id => ({ id, config: {} }));
}

function ids(list) {
    return list.map(({ id }) => id);
}

describe('splitExporterParams', () => {
    it('splits a parallel exporter off with the card sheets it uses', () => {
        const list = params('TestSplitImages', 'CardSheetExporter');
        const groups = splitExporterParams(list);
        expect(groups.roots).toEqual(['TestSplitImages']);
        expect(ids(groups.split)).toEqual(['TestSplitImages', 'CardSheetExporter']);
        expect(groups.local).toEqual([]);
    });

    it('keeps other exporters in the main window', () => {
        const groups = splitExporterParams(
            params('TestSplitImages', 'CardSheetExporter', 'TestPlain')
        );
        expect(ids(groups.split)).toEqual(['TestSplitImages', 'CardSheetExporter']);
        expect(ids(groups.local)).toEqual(['TestPlain']);
    });

    it('renders card sheets in both when another exporter uses them too', () => {
        const groups = splitExporterParams(
            params('TestSplitImages', 'CardSheetExporter', 'TestUsesSheets')
        );
        expect(ids(groups.split)).toEqual(['TestSplitImages', 'CardSheetExporter']);
        expect(ids(groups.local)).toEqual(['CardSheetExporter', 'TestUsesSheets']);
    });

    it('does not split an exporter whose outputs another exporter uses', () => {
        const list = params('TestSplitImagesUsed', 'CardSheetExporter', 'TestUsesImages');
        expect(splitExporterParams(list)).toBeNull();
    });

    it('does not split an exporter that uses an exporter which is not internal', () => {
        const list = params('TestSplitSavedSheets', 'TestSavedSheets');
        expect(splitExporterParams(list)).toBeNull();
    });

    it('returns null when no exporter can be split', () => {
        expect(splitExporterParams(params('TestPlain'))).toBeNull();
    });
});
