const BLUR_PASSES = 3;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function blurLine(input, output, { start, step, length, radius }) {
    const sample = index => input[start + clamp(index, 0, length - 1) * step];
    const span = 2 * radius + 1;
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset++) sum += sample(offset);
    for (let index = 0; index < length; index++) {
        output[start + index * step] = sum / span;
        sum += sample(index + radius + 1) - sample(index - radius);
    }
}

function blurAxis(input, output, { count, length, lineStride, step, radius }) {
    for (let line = 0; line < count; line++)
        blurLine(input, output, { start: line * lineStride, step, length, radius });
}

function boxBlur(values, width, height, radius) {
    const scratch = new Float32Array(values.length);
    const rows = { count: height, length: width, lineStride: width, step: 1, radius };
    const columns = { count: width, length: height, lineStride: 1, step: width, radius };
    blurAxis(values, scratch, rows);
    blurAxis(scratch, values, columns);
}

export function featherAlpha(alpha, width, height, radius) {
    const values = Float32Array.from(alpha);
    const passRadius = Math.max(1, Math.round(radius / 2));
    for (let pass = 0; pass < BLUR_PASSES; pass++)
        boxBlur(values, width, height, passRadius);
    return Uint8ClampedArray.from(values, Math.round);
}
