import { arrangeColumns, getVisibleColumns } from './columnArrangement.js';

describe('Card list column arrangement', () => {
    const columns = [
        { id: 'name' },
        { id: 'cost' },
        { id: 'type', hiddenByDefault: true }
    ];

    function summarize(arrangement) {
        return arrangement.map(({ column, visible }) => [column.id, visible]);
    }

    it('uses column defaults without a saved layout', () => {
        expect(summarize(arrangeColumns(columns, []))).toEqual([
            ['name', true], ['cost', true], ['type', false]
        ]);
    });

    it('applies saved order and visibility', () => {
        const layout = [
            { id: 'type', visible: true },
            { id: 'name', visible: true },
            { id: 'cost', visible: false }
        ];
        const arrangement = arrangeColumns(columns, layout);
        expect(summarize(arrangement)).toEqual([
            ['type', true], ['name', true], ['cost', false]
        ]);
        expect(getVisibleColumns(arrangement).map(column => column.id))
            .toEqual(['type', 'name']);
    });

    it('appends new columns and drops removed ones', () => {
        const layout = [
            { id: 'removed', visible: true },
            { id: 'cost', visible: true }
        ];
        expect(summarize(arrangeColumns(columns, layout))).toEqual([
            ['cost', true], ['name', true], ['type', false]
        ]);
    });
});
