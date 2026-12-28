import MoveDrag from './MoveDrag.js';
import ResizeDrag from './ResizeDrag.js';

const CROP_DRAGS = [MoveDrag, ResizeDrag];

export default function createCropDrag(grip, cropStart, bounds) {
    const Drag = CROP_DRAGS.find(Drag => Drag.matches(grip));
    return new Drag(grip, cropStart, bounds);
}
