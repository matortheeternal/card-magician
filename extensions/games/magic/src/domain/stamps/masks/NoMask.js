import StampMask from './StampMask.js';
import { drawContainTop, newStampCanvas } from './stampCanvas.js';

const STAMP_AREA = { x: 20, y: 20, width: 132, height: 112 };

export default class NoMask extends StampMask {
    async renderHolo(image) {
        return drawContainTop(newStampCanvas(), image, STAMP_AREA);
    }
}
