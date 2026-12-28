import ImageCrop from '../../../../domain/card/ImageCrop.js';
import CropGrip from './CropGrip.js';
import createCropDrag from './createCropDrag.js';

const BOUNDS = { width: 400, height: 300 };
const LOCKED = { keepAspectRatio: true, sizeAroundCenter: false };
const FREE = { keepAspectRatio: false, sizeAroundCenter: false };

function drag(grip, start, dx, dy, options) {
    const crop = start.clone();
    createCropDrag(grip, start.clone(), BOUNDS).apply(crop, dx, dy, options);
    return crop;
}

describe('crop drags', () => {
    it('keeps the aspect ratio when a locked edge reaches the image edge', () => {
        const start = new ImageCrop(200, 100, 100, 100);
        const crop = drag(new CropGrip(1, 0), start, 300, 0, LOCKED);
        expect(crop.width / crop.height).toBeCloseTo(2);
        expect(crop.yOffset).toBeGreaterThanOrEqual(0);
        expect(crop.yOffset + crop.height).toBeLessThanOrEqual(300);
        expect(crop.xOffset + crop.width).toBeLessThanOrEqual(400);
        expect(crop.height).toBeCloseTo(150);
    });

    it('anchors a locked corner at the opposite corner', () => {
        const start = new ImageCrop(100, 50, 200, 200);
        const crop = drag(new CropGrip(-1, -1), start, -500, -10, LOCKED);
        expect(crop.xOffset + crop.width).toBeCloseTo(300);
        expect(crop.yOffset + crop.height).toBeCloseTo(250);
        expect(crop.width / crop.height).toBeCloseTo(2);
        expect(crop.xOffset).toBeCloseTo(0);
    });

    it('clamps each axis on its own when unlocked', () => {
        const start = new ImageCrop(100, 100, 250, 50);
        const crop = drag(new CropGrip(1, 1), start, 200, 20, FREE);
        expect(crop.width).toBeCloseTo(150);
        expect(crop.height).toBeCloseTo(120);
        expect(crop.xOffset).toBeCloseTo(250);
    });

    it('keeps a moved crop inside the image', () => {
        const start = new ImageCrop(100, 100, 50, 50);
        const crop = drag(new CropGrip(0, 0), start, 500, -500, FREE);
        expect(crop.xOffset).toBe(300);
        expect(crop.yOffset).toBe(0);
    });

    it('grabs an edge from just outside the crop', () => {
        const crop = new ImageCrop(100, 100, 50, 50);
        const grip = CropGrip.at({ x: 156, y: 100 }, crop);
        expect([grip.x, grip.y]).toEqual([1, 0]);
        expect(CropGrip.at({ x: 170, y: 100 }, crop)).toBeNull();
    });
});
