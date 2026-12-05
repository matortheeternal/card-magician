import StampMask from './StampMask.js';
import { drawContain, newStampCanvas } from './stampCanvas.js';

export default class NoMask extends StampMask {
    async renderHolo(image) {
        return drawContain(newStampCanvas(), image);
    }
}
