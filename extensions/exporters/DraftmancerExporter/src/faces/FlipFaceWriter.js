import SplitFaceWriter from './SplitFaceWriter.js';

const FLIP_TEMPLATES = new Set(['magic/M15/Flip', 'magic/Eighth/Flip']);

export default class FlipFaceWriter extends SplitFaceWriter {
    static matches(face) {
        return FLIP_TEMPLATES.has(face.template) && super.matches(face);
    }

    get parts() {
        return [this.face.top, this.face.bottom];
    }

    get layout() {
        return 'flip';
    }
}
