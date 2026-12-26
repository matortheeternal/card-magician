import AftermathFaceWriter from './AftermathFaceWriter.js';
import FlipFaceWriter from './FlipFaceWriter.js';
import SplitFaceWriter from './SplitFaceWriter.js';
import StandardFaceWriter from './StandardFaceWriter.js';

const faceWriters = [
    AftermathFaceWriter,
    FlipFaceWriter,
    SplitFaceWriter,
    StandardFaceWriter
];

export function createFaceWriter(face) {
    const Writer = faceWriters.find(writer => writer.matches(face));
    return new Writer(face);
}
