import { findChoice, resolveFields, resolvedView } from './autoChoices.js';

describe('Auto choices', () => {
    const size = {
        id: 'size',
        type: 'select',
        options: [
            { id: 'auto', compute: face => (face.big ? 'large' : 'small') },
            { id: 'small' },
            { id: 'large' }
        ]
    };
    const frame = {
        id: 'frame',
        type: 'nested-menu',
        options: [{
            id: 'shape',
            items: [
                { id: 'shape/auto', compute: face => `shape/${face.size}` },
                { id: 'shape/small' }
            ]
        }]
    };
    const fields = [size, frame, { id: 'name', type: 'text' }];

    it('finds choices inside nested groups', () => {
        expect(findChoice(frame.options, 'shape/small')).toEqual({ id: 'shape/small' });
        expect(findChoice(frame.options, 'missing')).toBeUndefined();
    });

    it('resolves auto choices through the view so they can depend on each other', () => {
        const face = { size: 'auto', frame: 'shape/auto', name: 'Bear', big: true };
        const view = resolvedView(face, fields);
        expect(view.size).toBe('large');
        expect(view.frame).toBe('shape/large');
        expect(view.name).toBe('Bear');
        expect(face.size).toBe('auto');
    });

    it('resolves only option fields, passing explicit and unknown values through', () => {
        const face = { size: 'small', frame: 'custom/legacy', name: 'Bear' };
        const expected = { size: 'small', frame: 'custom/legacy' };
        expect(resolveFields(face, fields)).toEqual(expected);
    });
});
