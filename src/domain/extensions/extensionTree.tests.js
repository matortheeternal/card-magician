import { buildExtensionTree, extensionNodeKey } from './extensionTree.js';

describe('Extension tree', () => {
    const rows = [
        { id: 'magic/M15/Frame', type: 'cardpart' },
        { id: 'magic/M15/Art', type: 'cardpart' },
        { id: 'magic/Classic/ClassicArt', type: 'cardpart' },
        { id: 'magic', type: 'game' }
    ];

    it('groups rows by type and ID segments', () => {
        const roots = buildExtensionTree(rows);
        expect([...roots.keys()]).toEqual(['cardpart', 'game']);
        const magic = roots.get('cardpart').children.get('magic');
        expect(magic.count).toBe(3);
        expect(magic.sortedChildren.map(node => node.segment))
            .toEqual(['Classic', 'M15']);
        const m15 = magic.children.get('M15');
        expect(m15.sortedChildren.map(node => node.row.id))
            .toEqual(['magic/M15/Art', 'magic/M15/Frame']);
        expect(roots.get('game').children.get('magic').row).toBe(rows[3]);
    });

    it('identifies branches containing a row', () => {
        const roots = buildExtensionTree(rows);
        const key = extensionNodeKey(rows[0]);
        expect(key).toBe('cardpart/magic/M15/Frame');
        expect(roots.get('cardpart').children.get('magic').contains(key)).toBeTrue();
        expect(roots.get('game').contains(key)).toBeFalse();
    });
});
