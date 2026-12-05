import { initializeFields } from './fieldSystem.js';

const fields = [
    { id: 'cropMarks', type: 'switch', default: true },
    { id: 'gap', default: '1' },
    { id: 'pageSize', type: 'select', options: [{ id: 'letter' }, { id: 'a4' }] }
];

describe('initializeFields', () => {
    it('fills missing values with defaults', () => {
        expect(initializeFields(fields, { gap: '' }))
            .toEqual({ cropMarks: true, gap: '1', pageSize: 'letter' });
    });

    it('keeps values that were turned off or set to zero', () => {
        const values = initializeFields(fields, { cropMarks: false, gap: 0 });
        expect(values.cropMarks).toBe(false);
        expect(values.gap).toBe(0);
    });
});
