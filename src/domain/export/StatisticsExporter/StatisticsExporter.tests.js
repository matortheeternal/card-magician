import StatisticsRegistry from '../../statistics/StatisticsRegistry.js';
import { getExporter } from '../exporterManager.js';
import { buildStatisticsDataset } from './buildStatisticsDataset.js';
import { formatStatisticsCsv } from './formatStatisticsCsv.js';
import StatisticsExporter, {
    STATISTICS_CSV_FILE_NAME,
    STATISTICS_EXPORTER_ID,
    STATISTICS_JSON_FILE_NAME
} from './StatisticsExporter.js';

function createRegistry() {
    const registry = new StatisticsRegistry();
    registry.prepare = card => ({
        card,
        name: card.name,
        colors: card.colors,
        cost: card.cost,
        power: card.power,
        notes: card.notes,
        token: Boolean(card.token)
    });
    registry.cardForRecord = record => record.card;
    registry.include = record => !record.token;
    registry.packEligible = record => !record.token;
    registry.registerDimension('color', {
        label: 'Color',
        categories: [
            { id: 'W', label: 'White', color: '#ffffff' },
            { id: 'U', label: 'Blue', color: '#0000ff' }
        ],
        values: record => record.colors
    });
    registry.registerDimension('cost', {
        label: 'Cost',
        values: record => record.cost === null ? [] : [record.cost],
        compare: (a, b) => a - b
    });
    registry.registerField('cost', {
        label: 'Mana cost',
        value: record => record.cost
    });
    registry.registerField('power', {
        label: 'Power score',
        value: record => record.power,
        explain: record => ({ title: record.name, lines: record.notes ?? [] })
    });
    registry.registerFilter('high-power', {
        label: 'High power',
        test: record => Number.isFinite(record.power) && record.power >= 5
    });
    return registry;
}

function createProject() {
    return {
        name: 'Test Set',
        game: 'magic',
        pack: [{
            count: 1,
            pool: [{ expression: 'all', weight: 1 }]
        }],
        cards: [
            {
                baseName: 'sky-knight',
                name: 'Sky Knight, "Ace"',
                colors: ['W', 'U'],
                cost: 3,
                power: 6.5,
                notes: ['Flying +2', 'Stats +4.5']
            },
            {
                baseName: 'spirit-token',
                name: 'Spirit',
                colors: ['W'],
                cost: null,
                power: Number.NaN,
                notes: [],
                token: true
            }
        ]
    };
}

function matchAll(cards) {
    return cards;
}

describe('StatisticsExporter', () => {
    let originalProject;
    let originalGame;

    beforeEach(() => {
        originalProject = window.activeProject;
        originalGame = window.activeGame;
    });

    afterEach(() => {
        window.activeProject = originalProject;
        window.activeGame = originalGame;
    });

    it('registers as a native exporter with a default no-options form', () => {
        const metadata = getExporter(STATISTICS_EXPORTER_ID);
        expect(metadata.native).toBe(true);
        expect(metadata.folder).toBe('statistics');
        expect(metadata.form).toContain('exporter-no-options');
    });

    it('builds a dataset with schema, card values, pack rates, and explanations', () => {
        const dataset = buildStatisticsDataset(
            createRegistry(),
            createProject(),
            matchAll,
            1
        );

        expect(dataset.version).toBe(1);
        expect(dataset.project).toEqual({ name: 'Test Set', game: 'magic' });
        expect(dataset.packs).toBe(1);
        expect(dataset.cardCount).toBe(2);

        const colorSchema = dataset.schema.dimensions.find(d => d.id === 'color');
        expect(colorSchema.categories).toEqual([
            { id: 'W', label: 'White' },
            { id: 'U', label: 'Blue' }
        ]);

        const [knight, token] = dataset.cards;
        expect(knight.id).toBe('sky-knight');
        expect(knight.name).toBe('Sky Knight, "Ace"');
        expect(knight.included).toBe(true);
        expect(knight.packEligible).toBe(true);
        expect(knight.dimensions.color).toEqual(['W', 'U']);
        expect(knight.dimensions.cost).toEqual([3]);
        expect(knight.fields.cost).toBe(3);
        expect(knight.fields.power).toBe(6.5);
        expect(knight.fields['pack-rate']).toBe(0.5);
        expect(knight.fields['expected-copies']).toBe(0.5);
        expect(knight.filters['high-power']).toBe(true);
        expect(knight.filters['in-packs']).toBe(true);
        expect(knight.explanations).toEqual({
            power: ['Flying +2', 'Stats +4.5']
        });

        expect(token.included).toBe(false);
        expect(token.packEligible).toBe(false);
        expect(token.dimensions.cost).toEqual([]);
        expect(token.fields.power).toBeNull();
        expect(token.fields['pack-rate']).toBeNull();
        expect(token.explanations).toEqual({});
    });

    it('formats CSV with namespaced headers, multi-values, and RFC 4180 quoting', () => {
        const dataset = buildStatisticsDataset(
            createRegistry(),
            createProject(),
            matchAll,
            1
        );
        const lines = formatStatisticsCsv(dataset).trimEnd().split('\n');
        expect(lines.length).toBe(3);

        const headers = lines[0].split(',');
        expect(headers).toContain('dimension:color');
        expect(headers).toContain('dimension:cost');
        expect(headers).toContain('field:cost');
        expect(headers).toContain('field:power');
        expect(headers).toContain('filter:high-power');

        expect(lines[1]).toContain('"Sky Knight, ""Ace"""');
        expect(lines[1]).toContain('W;U');
        expect(lines[2]).toContain('spirit-token,Spirit,false,false');
    });

    it('produces JSON and CSV artifacts from the active project and game', async () => {
        window.activeProject = createProject();
        window.activeGame = {
            statistics: createRegistry(),
            filter: matchAll
        };
        const exporter = new StatisticsExporter({}, { id: STATISTICS_EXPORTER_ID });
        await exporter.prepare();
        expect(exporter.getOutputCount()).toBe(2);

        const outputs = [];
        for await (const output of exporter.produce())
            outputs.push(output);

        expect(outputs.map(o => o.filePath)).toEqual([
            STATISTICS_JSON_FILE_NAME,
            STATISTICS_CSV_FILE_NAME
        ]);

        const json = JSON.parse(await outputs[0].artifact.toBuffer());
        const csv = await outputs[1].artifact.toBuffer();
        expect(json.cardCount).toBe(2);
        expect(json.cards[0].id).toBe('sky-knight');
        expect(csv.startsWith('id,name,included,packEligible,')).toBe(true);
    });
});
