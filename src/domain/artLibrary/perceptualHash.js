const HASH_WIDTH = 9;
const HASH_HEIGHT = 8;
const NIBBLE = /.{4}/g;
const BLOCK = 16;
const SAMPLE_WIDTH = HASH_WIDTH * BLOCK;
const SAMPLE_HEIGHT = HASH_HEIGHT * BLOCK;
const LUMA = [0.299, 0.587, 0.114];
const NIBBLE_BIT_COUNTS = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

export function lumaValues(rgba) {
    const values = [];
    for (let index = 0; index < rgba.length; index += 4) {
        const [r, g, b] = rgba.subarray(index, index + 3);
        values.push(r * LUMA[0] + g * LUMA[1] + b * LUMA[2]);
    }
    return values;
}

export function differenceHash(luma) {
    let bits = '';
    for (let y = 0; y < HASH_HEIGHT; y++) {
        for (let x = 0; x < HASH_WIDTH - 1; x++) {
            const index = y * HASH_WIDTH + x;
            bits += luma[index + 1] > luma[index] ? '1' : '0';
        }
    }
    return bits.match(NIBBLE).map(nibble => parseInt(nibble, 2).toString(16)).join('');
}

function centerSquare({ width, height }) {
    const side = Math.min(width, height);
    return [Math.floor((width - side) / 2), Math.floor((height - side) / 2), side, side];
}

function blockLuma(rgba, x, y) {
    let total = 0;
    for (let row = 0; row < BLOCK; row++) {
        const start = ((y * BLOCK + row) * SAMPLE_WIDTH + x * BLOCK) * 4;
        total += lumaValues(rgba.subarray(start, start + BLOCK * 4))
            .reduce((sum, value) => sum + value, 0);
    }
    return total;
}

export function blockSums(rgba) {
    const values = [];
    for (let y = 0; y < HASH_HEIGHT; y++)
        for (let x = 0; x < HASH_WIDTH; x++) values.push(blockLuma(rgba, x, y));
    return values;
}

async function hashRegion(image, region) {
    const sample = await createImageBitmap(image, ...region, {
        resizeWidth: SAMPLE_WIDTH, resizeHeight: SAMPLE_HEIGHT, resizeQuality: 'high'
    });
    const canvas = new OffscreenCanvas(SAMPLE_WIDTH, SAMPLE_HEIGHT);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    context.drawImage(sample, 0, 0);
    sample.close();
    const { data } = context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT);
    return differenceHash(blockSums(data));
}

export function hashDistance(a, b) {
    let distance = 0;
    for (let index = 0; index < a.length; index++)
        distance += NIBBLE_BIT_COUNTS[parseInt(a[index], 16) ^ parseInt(b[index], 16)];
    return distance;
}

export async function perceptualHashOfBytes(bytes) {
    const image = await createImageBitmap(new Blob([bytes]), {
        imageOrientation: 'from-image'
    });
    try {
        return await hashRegion(image, [0, 0, image.width, image.height]);
    } finally {
        image.close();
    }
}

export async function perceptualHashes(image) {
    return {
        perceptualHash: await hashRegion(image, [0, 0, image.width, image.height]),
        centerHash: await hashRegion(image, centerSquare(image))
    };
}
