import { applyRenames } from './referenceRegistry.js';

describe('collection reference renames', () => {
    it('renames card and project references to renamed items', () => {
        const owlCard = {
            front: { cardStamp: 'flat/custom_owl', borderColor: 'custom_teal' },
            back: { faceSymbol: 'custom_moon' }
        };
        const plainCard = { front: { cardStamp: 'standard', borderColor: 'auto' } };
        const project = {
            cards: [owlCard, plainCard],
            defaultStamp: 'custom_owl',
            defaultBorderColor: 'black'
        };
        const result = applyRenames(project, [
            ['stamps', [['custom_owl', 'Owl']]],
            ['borderColors', [['custom_teal', 'Teal']]],
            ['faceSymbols', [['custom_moon', 'Moon']]]
        ]);
        expect(owlCard.front).toEqual({ cardStamp: 'flat/Owl', borderColor: 'Teal' });
        expect(owlCard.back.faceSymbol).toBe('Moon');
        expect(plainCard.front).toEqual({ cardStamp: 'standard', borderColor: 'auto' });
        expect(project.defaultStamp).toBe('Owl');
        expect([...result.cards]).toEqual([owlCard]);
        expect(result.projectChanged).toBeTrue();
    });
});
