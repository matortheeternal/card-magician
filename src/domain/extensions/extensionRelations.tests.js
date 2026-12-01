import { dependenciesOf, dependentsOf } from './extensionRelations.js';

describe('Extension relations', () => {
    const rows = [
        { id: 'magic', type: 'game', metadata: {}, installed: { version: '1.0' } },
        { id: 'frame', type: 'cardpart', metadata: {}, installed: { version: '0.1' } },
        { id: 'art', type: 'cardpart', metadata: {} },
        { id: 'template', type: 'template', metadata: {
            gameId: 'magic', gameVersion: '^1.0',
            card: ['art'], dependencies: { frame: '^0.2', missing: '*' }
        } }
    ];
    const rowsById = new Map(rows.map(row => [row.id, row]));

    it('describes whether each dependency is installed and compatible', () => {
        const dependencies = dependenciesOf(rows[3].metadata, rowsById);
        expect(dependencies.map(({ id, range, status }) => [id, range, status]))
            .toEqual(jasmine.arrayWithExactContents([
                ['magic', '^1.0', 'installed'],
                ['art', '*', 'not-installed'],
                ['frame', '^0.2', 'incompatible'],
                ['missing', '*', 'unavailable']
            ]));
    });

    it('finds the extensions that depend on an extension', () => {
        expect(dependentsOf('frame', rows).map(({ id, range }) => [id, range]))
            .toEqual([['template', '^0.2']]);
        expect(dependentsOf('template', rows)).toEqual([]);
    });
});
