import ImageFieldValue from '../../card/ImageFieldValue.js';
import { openContext, restoreContext } from '../../../ui/systems/objectUrlSystem.js';
import { placeImages } from './importedImages.js';

const ONE_PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwAD'
    + 'hgGAWjR9awAAAABJRU5ErkJggg==';

function pngBytes() {
    return Uint8Array.from(atob(ONE_PIXEL), char => char.charCodeAt(0));
}

describe('placeImages', () => {
    let urlContext;
    beforeEach(() => { urlContext = openContext(); });
    afterEach(() => restoreContext(urlContext));

    it('puts each PNG in its field as an image value', async () => {
        const cardData = { front: { top: {} } };
        await placeImages(cardData, {
            'front.artImage': pngBytes(), 'front.top.artImage': pngBytes()
        });
        expect(cardData.front.artImage instanceof ImageFieldValue).toBeTrue();
        expect(cardData.front.artImage.width).toBe(1);
        expect(cardData.front.artImage.dirty).toBeTrue();
        expect(cardData.front.top.artImage instanceof ImageFieldValue).toBeTrue();
    });

    it('skips fields the card does not have', async () => {
        const cardData = { front: {} };
        await placeImages(cardData, { 'back.artImage': pngBytes() });
        expect(cardData).toEqual({ front: {} });
    });
});
