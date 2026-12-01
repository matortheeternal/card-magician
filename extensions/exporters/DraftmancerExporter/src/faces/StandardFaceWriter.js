import FaceWriter from './FaceWriter.js';

export default class StandardFaceWriter extends FaceWriter {
    static matches() {
        return true;
    }
}
