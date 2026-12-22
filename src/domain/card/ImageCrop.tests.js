import ImageCrop from './ImageCrop.js';
import ImageFieldValue from './ImageFieldValue.js';
import { openContext, restoreContext } from '../../ui/systems/objectUrlSystem.js';

describe('ImageCrop', () => {
    describe('forAspectRatio', () => {
        it('crops vertically and centers when image is taller than aspect ratio', () => {
            const crop = ImageCrop.forAspectRatio(1000, 1000, 2);
            expect({ ...crop }).toEqual({
                width: 1000,
                height: 500,
                xOffset: 0,
                yOffset: 250
            });
        });

        it('crops horizontally and centers when image is wider than aspect ratio', () => {
            const crop = ImageCrop.forAspectRatio(1000, 500, 1);
            expect({ ...crop }).toEqual({
                width: 500,
                height: 500,
                xOffset: 250,
                yOffset: 0
            });
        });

        it('rounds and clamps fractional crop dimensions', () => {
            const crop = ImageCrop.forAspectRatio(1000, 1000, 626 / 459);
            expect({ ...crop }).toEqual({
                width: 1000,
                height: 733,
                xOffset: 0,
                yOffset: 133
            });
        });

        it('falls back to full image dimensions when aspect ratio is absent', () => {
            expect({ ...ImageCrop.forAspectRatio(800, 600) }).toEqual({
                width: 800,
                height: 600,
                xOffset: 0,
                yOffset: 0
            });
            expect({ ...ImageCrop.forAspectRatio(800, 600, 0) }).toEqual({
                width: 800,
                height: 600,
                xOffset: 0,
                yOffset: 0
            });
        });
    });

    describe('ImageFieldValue.fromFile', () => {
        let art, previousContext;

        beforeAll(async () => {
            const response = await fetch('/tests/fixtures/art.jpg');
            art = new File([await response.blob()], 'art.jpg', { type: 'image/jpeg' });
        });

        beforeEach(() => {
            previousContext = openContext();
        });

        afterEach(() => {
            restoreContext(previousContext);
        });

        it('applies the default crop when given an aspect ratio', async () => {
            const aspectRatio = 2;
            const value = await ImageFieldValue.fromFile(art, aspectRatio);
            const expected = ImageCrop.forAspectRatio(
                value.width, value.height, aspectRatio
            );
            expect({ ...value.crop }).toEqual({ ...expected });
        });

        it('uses the full image when no aspect ratio is given', async () => {
            const value = await ImageFieldValue.fromFile(art);
            expect({ ...value.crop }).toEqual({
                width: value.width,
                height: value.height,
                xOffset: 0,
                yOffset: 0
            });
        });
    });
});
