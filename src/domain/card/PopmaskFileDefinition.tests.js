import CardImageFileDefinition from './CardImageFileDefinition.js';
import PopmaskFileDefinition from './PopmaskFileDefinition.js';
import ImageFieldValue from './ImageFieldValue.js';
import { retainImage } from './imageRetention.js';

function popmaskDefinition(key, options) {
    return new PopmaskFileDefinition(new CardImageFileDefinition(key, options));
}

function artWithPopmask() {
    const art = new ImageFieldValue('blob:art', 300, 200);
    art.popmask = new ImageFieldValue('data:image/png;base64,aGVsbG8=');
    return art;
}

describe('Popmask files', () => {
    const card = { baseName: 'Bear', front: {}, back: {} };

    it('names each popmask after the face of its art', () => {
        expect(popmaskDefinition('front.artImage').getFilename(card))
            .toBe('Bear - Popmask.png');
        const back = popmaskDefinition('back.artImage', { suffix: ' - Back' });
        expect(back.getFilename(card)).toBe('Bear - Back Popmask.png');
    });

    it('attaches a loaded popmask to its art', async () => {
        const definition = popmaskDefinition('front.artImage');
        card.front.artImage = new ImageFieldValue('blob:art', 300, 200);
        await definition.setFieldValue(card, '/cards/Bear - Popmask.png');
        expect(card.front.artImage.popmask.imageUrl)
            .toBe('/project/cards/Bear%20-%20Popmask.png');
    });

    it('ignores a popmask file for a face without art', async () => {
        const definition = popmaskDefinition('back.artImage', { suffix: ' - Back' });
        await definition.setFieldValue({ front: {} }, '/cards/Bear - Back Popmask.png');
        expect(definition.getField({ front: {} })).toBeUndefined();
    });

    it('clears the popmask file when its art is replaced', () => {
        const definition = popmaskDefinition('front.artImage');
        card.front.artImage = artWithPopmask();
        expect(definition.isCleared(card)).toBeFalse();
        card.front.artImage = new ImageFieldValue('blob:other', 300, 200);
        expect(definition.isCleared(card)).toBeTrue();
    });

    it('keeps the popmask file for a face that is gone', () => {
        const definition = popmaskDefinition('back.artImage', { suffix: ' - Back' });
        expect(definition.isCleared({ front: {} })).toBeFalse();
    });

    it('keeps an independent popmask through cloning and retention', async () => {
        const art = artWithPopmask();
        const clone = art.clone();
        clone.popmask.imageUrl = null;
        expect(art.hasPopmask).toBeTrue();
        expect((await retainImage(art)).popmask.imageUrl).toBe(art.popmask.imageUrl);
    });
});
