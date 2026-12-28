const BLUR_PASSES = 3;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function readLine(input, { start, step, length, radius }, padded) {
    for (let index = 0; index < padded.length; index++)
        padded[index] = input[start + clamp(index - radius, 0, length - 1) * step];
}

function slideWindow(padded, output, { start, step, length, radius }) {
    const span = 2 * radius + 1;
    let sum = 0;
    for (let index = 0; index < span; index++) sum += padded[index];
    for (let index = 0; index < length; index++) {
        output[start + index * step] = sum / span;
        sum += padded[index + span] - padded[index];
    }
}

function blurLine(input, output, line, padded) {
    readLine(input, line, padded);
    slideWindow(padded, output, line);
}

function blurAxis(input, output, { count, length, lineStride, step, radius }) {
    const padded = new Float32Array(length + 2 * radius + 1);
    const current = { start: 0, step, length, radius };
    for (let line = 0; line < count; line++) {
        current.start = line * lineStride;
        blurLine(input, output, current, padded);
    }
}

function boxBlur(values, width, height, radius) {
    const scratch = new Float32Array(values.length);
    const rows = { count: height, length: width, lineStride: width, step: 1, radius };
    const columns = { count: width, length: height, lineStride: 1, step: width, radius };
    blurAxis(values, scratch, rows);
    blurAxis(scratch, values, columns);
}

function passRadius(radius) {
    return Math.max(1, Math.round(radius / 2));
}

export function featherReach(radius) {
    return BLUR_PASSES * passRadius(radius);
}

export function featherAlpha(alpha, width, height, radius) {
    const values = new Float32Array(alpha);
    for (let pass = 0; pass < BLUR_PASSES; pass++)
        boxBlur(values, width, height, passRadius(radius));
    return new Uint8ClampedArray(values);
}
