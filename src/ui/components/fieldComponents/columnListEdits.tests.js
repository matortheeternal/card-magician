import { moveColumn, setColumnVisibility } from './columnListEdits.js';

describe('Column list edits', () => {
    const columns = ['a', 'b', 'c', 'd'].map(id => ({ id, visible: true }));

    function ids(list) {
        return list.map(column => column.id);
    }

    it('moves a column into the target position', () => {
        expect(ids(moveColumn(columns, 'a', 2))).toEqual(['b', 'c', 'a', 'd']);
        expect(ids(moveColumn(columns, 'd', 1))).toEqual(['a', 'd', 'b', 'c']);
    });

    it('leaves columns unchanged for moves outside the list', () => {
        expect(moveColumn(columns, 'a', -1)).toBe(columns);
        expect(moveColumn(columns, 'd', 4)).toBe(columns);
        expect(moveColumn(columns, 'missing', 1)).toBe(columns);
    });

    it('changes visibility of one column', () => {
        const changed = setColumnVisibility(columns, 'b', false);
        expect(changed.map(column => column.visible)).toEqual([true, false, true, true]);
        expect(columns[1].visible).toBeTrue();
    });
});
