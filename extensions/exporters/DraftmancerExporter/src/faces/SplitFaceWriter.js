import FaceWriter from './FaceWriter.js';

export default class SplitFaceWriter extends FaceWriter {
    static matches(face) {
        return Boolean(face.top && face.bottom);
    }

    get parts() {
        return [this.face.bottom, this.face.top];
    }

    get layout() {
        return 'split';
    }
}
