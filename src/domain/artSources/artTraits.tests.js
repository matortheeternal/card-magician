import { groupTraits } from './artTraits.js';

describe('Art traits', () => {
    it('groups confident predictions, most confident first', () => {
        const groups = groupTraits([
            { groupName: 'color', label: 'R', score: 0.6 },
            { groupName: 'color', label: 'G', score: 0.94 },
            { groupName: 'color', label: 'B', score: 0.04 },
            { groupName: 'type', label: 'Land', score: 0.1 },
            { groupName: 'subject', probeSet: 'openai-tags', label: 'wings', score: 1 }
        ]);
        expect(groups).toEqual([
            {
                id: 'colors',
                traits: [{ label: 'G', score: 0.94 }, { label: 'R', score: 0.6 }]
            },
            { id: 'tags', traits: [{ label: 'wings', score: 1 }] }
        ]);
    });
});
