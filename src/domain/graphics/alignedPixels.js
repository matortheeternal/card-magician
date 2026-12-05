import { imageToCanvas } from '../../shared/imageUtils.js';

function sampleOffsets(length, scale, stride) {
    const offsets = new Int32Array(length);
    for (let i = 0; i < length; i++)
        offsets[i] = Math.floor(i * scale) * stride;
    return offsets;
}

function copyRow(out, data, rowStart, rowOffset, columns) {
    for (let x = 0; x < columns.length; x++) {
        const from = rowOffset + columns[x];
        const to = rowStart + x * 4;
        out[to] = data[from];
        out[to + 1] = data[from + 1];
        out[to + 2] = data[from + 2];
        out[to + 3] = data[from + 3];
    }
}

function resample(data, source, target) {
    const out = new Uint8ClampedArray(source.width * source.height * 4);
    const columns = sampleOffsets(source.width, target.width / source.width, 4);
    const rows = sampleOffsets(
        source.height, target.height / source.height, target.width * 4
    );
    for (let y = 0; y < rows.length; y++)
        copyRow(out, data, y * source.width * 4, rows[y], columns);
    return out;
}

export default function alignedPixels(source, target) {
    const { data } = imageToCanvas(target).imageData;
    const sameSize = target.width === source.width
        && target.height === source.height;
    return sameSize ? data : resample(data, source, target);
}
