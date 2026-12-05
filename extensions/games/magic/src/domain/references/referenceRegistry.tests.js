import { collectionReferences } from './referenceRegistry.js';

describe('collection references', () => {
    it('renames the cards and project defaults that use a renamed stamp', () => {
        const owlCard = { front: { cardStamp: 'flat/Owl' }, back: { cardStamp: 'Owl' } };
        const plainCard = { front: { cardStamp: 'standard' } };
        const project = { defaultStamp: 'Owl' };
        const stamps = collectionReferences.stamps;
        const renamed = stamps.renameInCards([owlCard, plainCard], 'Owl', 'Barn Owl');
        expect(renamed).toEqual([owlCard]);
        expect(owlCard.front.cardStamp).toBe('flat/Barn Owl');
        expect(owlCard.back.cardStamp).toBe('Barn Owl');
        expect(plainCard.front.cardStamp).toBe('standard');
        expect(stamps.renameInProject(project, 'Owl', 'Barn Owl')).toBeTrue();
        expect(project.defaultStamp).toBe('Barn Owl');
    });

    it('renames border colors on every face model', () => {
        const card = { front: { borderColor: 'Teal' }, back: { borderColor: 'auto' } };
        collectionReferences.borderColors.renameInCards([card], 'Teal', 'Sea');
        expect(card.front.borderColor).toBe('Sea');
        expect(card.back.borderColor).toBe('auto');
    });
});
