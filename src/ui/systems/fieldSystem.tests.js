import { initializeFields, knownFieldValue } from './fieldSystem.js';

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

describe('knownFieldValue', () => {
    const frame = {
        id: 'frame', type: 'select',
        options: [{ id: 'auto' }, { id: 'basic' }, { id: 'snow' }]
    };
    const watermark = {
        id: 'watermark', type: 'nested-menu', default: null,
        options: [{ id: 'mana', items: [{ id: 'mana/w' }] }]
    };

    it('keeps a value the field offers', () => {
        expect(knownFieldValue(frame, 'snow')).toBe('snow');
        expect(knownFieldValue(watermark, 'mana/w')).toBe('mana/w');
    });

    it('replaces a value the field does not offer with its default', () => {
        expect(knownFieldValue(frame, 'extended')).toBe('auto');
        expect(knownFieldValue(watermark, 'custom/gone')).toBeNull();
    });

    it('keeps values of fields without single choices', () => {
        const hybridStyle = { type: 'multiselect', options: [{ id: 'reverse' }] };
        const extras = { type: 'checkboxlist', options: [{ id: 'avoidCoveringDevoid' }] };
        expect(knownFieldValue(hybridStyle, ['other'])).toEqual(['other']);
        expect(knownFieldValue(extras, { other: true })).toEqual({ other: true });
        expect(knownFieldValue({ id: 'name' }, 'Forest')).toBe('Forest');
    });
});
