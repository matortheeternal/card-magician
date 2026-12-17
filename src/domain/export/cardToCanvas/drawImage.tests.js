import { imageRect } from './drawImage.js';

describe('imageRect', () => {
    const rootRect = { left: 10, top: 20 };

    it('uses the full element rect by default', () => {
        const rect = { left: 30, top: 50, width: 180, height: 120 };
        const bitmap = { width: 470, height: 470 };

        expect(imageRect(rect, bitmap, { objectFit: 'fill' }, rootRect)).toEqual({
            x: 20,
            y: 30,
            width: 180,
            height: 120
        });
    });

    it('fits and centers square images for object-fit contain', () => {
        const rect = { left: 30, top: 50, width: 180, height: 120 };
        const bitmap = { width: 480, height: 480 };

        expect(imageRect(rect, bitmap, { objectFit: 'contain' }, rootRect)).toEqual({
            x: 50,
            y: 30,
            width: 120,
            height: 120
        });
    });

    it('fits and centers wide images for object-fit contain', () => {
        const rect = { left: 30, top: 50, width: 180, height: 120 };
        const bitmap = { width: 500, height: 250 };

        expect(imageRect(rect, bitmap, { objectFit: 'contain' }, rootRect)).toEqual({
            x: 20,
            y: 45,
            width: 180,
            height: 90
        });
    });
});
