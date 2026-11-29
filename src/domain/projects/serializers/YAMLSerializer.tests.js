import YAMLSerializer from './YAMLSerializer.js';

describe('Project YAML serialization', () => {
    const serializer = new YAMLSerializer();

    it('reads existing cards and preserves their values when written again', async () => {
        const source = [
            'front:', '  name: On', '  defense: 0', '  showPT: TRUE',
            '  manaCost: { __type: ManaCost, data: "{1}{R}" }',
            '  rulesText: |-', '    Flying', '    First strike',
            '  collectorNumber: "0123"'
        ].join('\n');
        const expected = {
            front: {
                name: 'On', defense: 0, showPT: true,
                manaCost: { __type: 'ManaCost', data: '{1}{R}' },
                rulesText: 'Flying\nFirst strike', collectorNumber: '0123'
            }
        };

        const data = await serializer.decode(source);
        expect(data).toEqual(expected);
        expect(await serializer.decode(await serializer.encode(data))).toEqual(expected);
    });
});
