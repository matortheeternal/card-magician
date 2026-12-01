import SplitFaceWriter from './SplitFaceWriter.js';

const AFTERMATH_TEMPLATE = 'magic/M15/Aftermath';

export default class AftermathFaceWriter extends SplitFaceWriter {
    static matches(face) {
        return face.template === AFTERMATH_TEMPLATE && super.matches(face);
    }

    get parts() {
        return [this.face.top, this.face.bottom];
    }

    get layout() {
        return undefined;
    }
}
