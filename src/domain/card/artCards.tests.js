import ImageSource from './ImageSource.js';
import { artCreditChanges, canCreateArtCards, createArtCard } from './artCards.js';

class TestCard {
    front = {};
}

const game = {
    Card: TestCard,
    artFieldPath: 'front.artImage',
    defaultTemplateId: 'test/Main',
    artCreditFields: source => ({ illustrator: source.artist, designer: '' })
};

function image(artist) {
    return { imageUrl: 'blob:art', source: artist ? new ImageSource({ artist }) : null };
}

describe('Cards made from art', () => {
    it('places the image at the game art path with the default template', () => {
        const art = image('Jane Doe');
        const card = createArtCard(game, art);
        expect(card.front.artImage).toBe(art);
        expect(card.front.template).toBe('test/Main');
        expect(card.front.illustrator).toBe('Jane Doe');
        expect(card.front.designer).toBeUndefined();
    });

    it('starts from the given face values', () => {
        const face = { template: 'auto', superType: 'Land' };
        const card = createArtCard(game, image(), face);
        expect(card.front.template).toBe('auto');
        expect(card.front.superType).toBe('Land');
    });

    it('credits only blank fields', () => {
        const source = new ImageSource({ artist: 'Jane Doe' });
        expect(artCreditChanges(game, { illustrator: 'Someone' }, source)).toEqual([]);
        expect(artCreditChanges(game, { illustrator: ' ' }, source)).toEqual([
            { fieldId: 'illustrator', oldValue: ' ', newValue: 'Jane Doe' }
        ]);
        expect(artCreditChanges(game, {}, null)).toEqual([]);
    });

    it('is unavailable for games without an art field', () => {
        expect(canCreateArtCards(game)).toBeTrue();
        expect(canCreateArtCards({ artFieldPath: null })).toBeFalse();
    });
});
