import AftermathFaceWriter from './AftermathFaceWriter.js';
import SplitFaceWriter from './SplitFaceWriter.js';
import StandardFaceWriter from './StandardFaceWriter.js';

const faceWriters = [
    AftermathFaceWriter,
    SplitFaceWriter,
    StandardFaceWriter
];

export function createFaceWriter(face) {
    const Writer = faceWriters.find(writer => writer.matches(face));
    return new Writer(face);
}
